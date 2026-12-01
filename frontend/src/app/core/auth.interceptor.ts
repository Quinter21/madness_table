import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { catchError, throwError } from "rxjs";
import { environment } from "../../environments/environment";
import { AuthService } from "./auth.service";

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    if (!req.url.startsWith(environment.apiUrl)) {
        return next(req);
    }

    const auth = inject(AuthService);
    const token = auth.token;
    const authorized = token
        ? req.clone({ setHeaders: { Authorization: `Bearer ${token}`}})
        : req;

    return next(authorized).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401 && !req.url.endsWith('api/auth/login')) {
                auth.logout();
            }
            return throwError(() => error);
        })
    );
};
