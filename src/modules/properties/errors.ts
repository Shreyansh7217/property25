export class PropertyValidationError extends Error {
  readonly code: string;
  constructor(message: string, code = "PROPERTY_VALIDATION_ERROR") {
    super(message);
    this.name = "PropertyValidationError";
    this.code = code;
  }
}

export class PropertyConflictError extends Error {
  readonly code: string;
  constructor(message: string, code = "PROPERTY_CONFLICT") {
    super(message);
    this.name = "PropertyConflictError";
    this.code = code;
  }
}

export class PropertyNotFoundError extends Error {
  readonly code: string;
  constructor(message = "Property record was not found.", code = "PROPERTY_NOT_FOUND") {
    super(message);
    this.name = "PropertyNotFoundError";
    this.code = code;
  }
}
