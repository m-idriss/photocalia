import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GlobalErrorHandler } from './global-error-handler';
import { LoggerService } from './logger.service';

describe('GlobalErrorHandler', () => {
  function setup(platform: 'browser' | 'server') {
    const logger = jasmine.createSpyObj<LoggerService>('LoggerService', ['error']);
    TestBed.configureTestingModule({
      providers: [
        GlobalErrorHandler,
        { provide: PLATFORM_ID, useValue: platform },
        { provide: LoggerService, useValue: logger },
      ],
    });
    return { handler: TestBed.inject(GlobalErrorHandler), logger };
  }

  it('does not send details of browser exceptions to the logger', () => {
    const { handler, logger } = setup('browser');
    const error = new Error('synthetic private browser detail');
    handler.handleError(error);

    expect(logger.error).toHaveBeenCalledOnceWith(
      'Unhandled application error',
      'GlobalErrorHandler',
    );
  });

  it('retains bounded diagnostics for server rendering failures', () => {
    const { handler, logger } = setup('server');
    const error = new Error('m'.repeat(600));
    error.stack = 's'.repeat(2100);
    handler.handleError(error);

    expect(logger.error).toHaveBeenCalledOnceWith(
      'Unhandled application error',
      'GlobalErrorHandler',
      { message: 'm'.repeat(500), stack: 's'.repeat(2000) },
    );
  });
});
