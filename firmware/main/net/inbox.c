#include "net/inbox.h"

#include <stdio.h>
#include <string.h>
#include "capture/capture.h"
#include "cJSON.h"
#include "esp_http_client.h"
#include "esp_log.h"
#include "sdkconfig.h"

static const char *TAG = "inbox";
#define RESPONSE_MAX 1024

static void parse_ack(const char *body, ack_t *ack)
{
    memset(ack, 0, sizeof *ack);
    ack->status = ACK_UNKNOWN;
    cJSON *root = cJSON_Parse(body);
    if (!root) return;
    const cJSON *v;
    if ((v = cJSON_GetObjectItem(root, "id")) && cJSON_IsString(v)) strlcpy(ack->id, v->valuestring, sizeof ack->id);
    if ((v = cJSON_GetObjectItem(root, "status")) && cJSON_IsString(v)) {
        ack->status = !strcmp(v->valuestring, "ready") ? ACK_READY : !strcmp(v->valuestring, "failed") ? ACK_FAILED : ACK_RECEIVED;
    }
    if ((v = cJSON_GetObjectItem(root, "title")) && cJSON_IsString(v)) strlcpy(ack->title, v->valuestring, sizeof ack->title);
    if ((v = cJSON_GetObjectItem(root, "kind")) && cJSON_IsString(v)) strlcpy(ack->kind, v->valuestring, sizeof ack->kind);
    const cJSON *mood = cJSON_GetObjectItem(root, "mood");
    if (mood) {
        if ((v = cJSON_GetObjectItem(mood, "valence")) && cJSON_IsNumber(v)) ack->valence = (float)v->valuedouble;
        if ((v = cJSON_GetObjectItem(mood, "energy")) && cJSON_IsNumber(v)) ack->energy = (float)v->valuedouble;
    }
    cJSON_Delete(root);
}

static int request(esp_http_client_method_t method, const char *path, const char *capture_header,
                   const uint8_t *body, size_t len, ack_t *ack)
{
    char url[160];
    snprintf(url, sizeof url, "%s%s", CONFIG_TRACE_INBOX_URL, path);
    /* The Trace-Capture header alone is ~500 bytes, so give the request room. */
    esp_http_client_config_t cfg = { .url = url, .method = method, .timeout_ms = 15000, .buffer_size_tx = 2048 };
    esp_http_client_handle_t c = esp_http_client_init(&cfg);
    char auth[96];
    snprintf(auth, sizeof auth, "Bearer %s", CONFIG_TRACE_INBOX_TOKEN);
    esp_http_client_set_header(c, "authorization", auth);
    if (capture_header) {
        esp_http_client_set_header(c, "trace-capture", capture_header);
        esp_http_client_set_header(c, "content-type", "application/octet-stream");
    }

    int status = 0;
    char response[RESPONSE_MAX] = "";
    if (esp_http_client_open(c, len) == ESP_OK) {
        size_t sent = 0;
        while (sent < len) {
            int n = esp_http_client_write(c, (const char *)body + sent, len - sent);
            if (n <= 0) break;
            sent += n;
        }
        if (sent == len && esp_http_client_fetch_headers(c) >= 0) {
            status = esp_http_client_get_status_code(c);
            int n = esp_http_client_read_response(c, response, sizeof response - 1);
            response[n > 0 ? n : 0] = '\0';
        }
    }
    esp_http_client_cleanup(c);
    if (status == 0) ESP_LOGW(TAG, "inbox not reachable at %s", CONFIG_TRACE_INBOX_URL);
    else if (ack) parse_ack(response, ack);
    return status;
}

int inbox_send(const char *capture_json, const uint8_t *wav, size_t len, ack_t *ack)
{
    char header[1024];
    if (capture_base64url(capture_json, strlen(capture_json), header, sizeof header) < 0) return -1;
    return request(HTTP_METHOD_POST, "/v1/captures", header, wav, len, ack);
}

int inbox_ack(const char *id, ack_t *ack)
{
    char path[64];
    snprintf(path, sizeof path, "/v1/captures/%s", id);
    return request(HTTP_METHOD_GET, path, NULL, NULL, 0, ack);
}
