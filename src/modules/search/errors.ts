export class SearchValidationError extends Error {
  readonly code: string;
  readonly issues?: string[];
  constructor(message: string, code = "SEARCH_VALIDATION_ERROR", issues?: string[]) {
    super(message);
    this.name = "SearchValidationError";
    this.code = code;
    this.issues = issues;
  }
}

export class SearchConflictError extends Error {
  readonly code: string;
  constructor(message: string, code = "SEARCH_CONFLICT") {
    super(message);
    this.name = "SearchConflictError";
    this.code = code;
  }
}

export class SearchNotFoundError extends Error {
  readonly code: string;
  constructor(message: string, code = "SEARCH_NOT_FOUND") {
    super(message);
    this.name = "SearchNotFoundError";
    this.code = code;
  }
}
