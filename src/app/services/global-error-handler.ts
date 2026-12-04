import { isPlatformServer } from '@angular/common';
import { ErrorHandler, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { LoggerService } from './logger.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly logger = inject(LoggerService);
  private readonly isServer = isPlatformServer(inject(PLATFORM_ID));

  handleError(error: unknown): void {
    const event = 'Unhandled application error';
    const context = 'GlobalErrorHandler';
    if (!this.isServer) {
      this.logger.error(event, context);
      return;
    }

    // Server rendering failures need diagnostics. Keep them out of browser telemetry.
    const details =
      error instanceof Error
        ? { message: error.message.slice(0, 500), stack: error.stack?.slice(0, 2000) }
        : { message: typeof error === 'string' ? error.slice(0, 500) : 'Non-Error value thrown' };
    this.logger.error(event, context, details);
  }
}
