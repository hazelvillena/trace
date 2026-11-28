# 0005 · A thin inbox; the vault belongs to the app

Status: Accepted · Date: 2026-11-27

## Context
Capture must work even when the phone is asleep or away; iOS does not let an app wait for a device in the background. But the data must belong to the user's app, not a server.

## Decision
The pet uploads to a small inbox. The inbox runs `brain` (transcribe, summarise, categorise), answers with a CaptureAck, holds the Thought until the app collects it, then deletes it. Linking and themes run in the app, where the whole vault is.

## Consequences
- The inbox never sees your history, only the thought in transit.
- The inbox can run on the laptop for the pilot and move to a host later without changing the contract.
- API keys for AI providers live in the inbox, never on the device.
