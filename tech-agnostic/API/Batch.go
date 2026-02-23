package main

import "encoding/json"

type BatchRequest struct {
	Method   string             `json:"method"`
	URL      string             `json:"url,omitempty"`
	Headers  map[string]string  `json:"headers,omitempty"`
	Body     json.RawMessage    `json:"body,omitempty"`
}

type BatchResponse struct {
	Status  uint16          `json:"status"`
	Method  string          `json:"method"`
	Body    any `json:"body"`
}
