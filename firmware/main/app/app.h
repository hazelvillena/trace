#pragma once
/*
 * Rascal's state machine. Inputs (hold, network, inbox answers) become events on one queue;
 * one task handles them in order, so nothing races.
 */

void app_start(void);
