// Error type for expected, user-facing API failures. Routes translate
// ApiError into a JSON response with its status; anything else is
// unexpected and handled centrally as a 500.

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}