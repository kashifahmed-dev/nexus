import { OAuthClientRecord } from "../server/middlewares/controller/Oauth.controller.js";

type ClientValidationErrorType = {
  ok: false;
  error: "invalid_client";
  error_description: "Unknown client_id.";
};
type RedirectUriValidationErrorType = {
  ok: false;
  error: "invalid_redirect_uri";
  error_description: "redirect_uri does not match registered URIs.";
};
type InvalidRequest = {
  ok: false;
  error: "invalid_request";
  error_description: "client_id and redirect_uri are required";
};
type Default = { ok: true; client: OAuthClientRecord };

export type ValidationErrorPayload =
  | ClientValidationErrorType
  | RedirectUriValidationErrorType
  | InvalidRequest;
export type ValidationResult = ValidationErrorPayload | Default;
