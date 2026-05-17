var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var ResponseInterceptor_1;
import { Injectable, Logger } from "@nestjs/common";
import { map, tap } from "rxjs/operators";
let ResponseInterceptor = ResponseInterceptor_1 = class ResponseInterceptor {
    logger = new Logger(ResponseInterceptor_1.name);
    intercept(context, next) {
        const request = context.switchToHttp().getRequest();
        const start = Date.now();
        return next.handle().pipe(tap(() => {
            this.logger.log(`${request.method} ${request.url} → ${Date.now() - start}ms`);
        }), map((data) => ({
            success: true,
            data,
            timestamp: new Date().toISOString(),
        })));
    }
};
ResponseInterceptor = ResponseInterceptor_1 = __decorate([
    Injectable()
], ResponseInterceptor);
export { ResponseInterceptor };
//# sourceMappingURL=response.interceptor.js.map