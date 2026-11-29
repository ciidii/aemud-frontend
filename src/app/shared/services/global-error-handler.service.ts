import {ErrorHandler, Injectable} from '@angular/core';
import * as Sentry from "@sentry/angular";

@Injectable()
export class GlobalErrorHandlerService implements ErrorHandler {
  handleError(error: unknown): void {
    const targetError =
      typeof error === 'object' && error !== null && 'originalException' in error
        ? (error as { originalException: unknown }).originalException
        : error;
    Sentry.captureException(targetError);
  }
}
