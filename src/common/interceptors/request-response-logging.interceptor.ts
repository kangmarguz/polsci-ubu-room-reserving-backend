import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from "@nestjs/common";
import { Observable, tap } from "rxjs";

interface HttpRequest {
  method: string;
  originalUrl?: string;
  url: string;
  body?: unknown;
}

const REDACTED = "[REDACTED]";
const SENSITIVE_KEYS = new Set(["password", "passwordHash", "accessToken", "authorization", "token"]);

@Injectable()
export class RequestResponseLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestResponseLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<HttpRequest>();
    const route = `${request.method} ${request.originalUrl ?? request.url}`;

    this.logger.log(`in coming request ${route} ${JSON.stringify(this.redactSensitiveData(request.body))}`);

    return next.handle().pipe(
      tap((responseBody: unknown) => {
        this.logger.log(`out going response ${route} ${JSON.stringify(this.redactSensitiveData(responseBody))}`);
      })
    );
  }

  private redactSensitiveData(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.redactSensitiveData(item));
    }

    if (value instanceof Date) {
      return value;
    }

    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          SENSITIVE_KEYS.has(key) ? REDACTED : this.redactSensitiveData(item)
        ])
      );
    }

    return value;
  }
}
