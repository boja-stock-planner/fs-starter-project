export class InvalidUnggahanError extends Error {
  constructor(message, detail) {
    super(message);
    this.detail = detail;
  }
}
