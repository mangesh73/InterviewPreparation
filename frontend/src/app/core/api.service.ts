import { UiStateService } from "./ui-state.service";
import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { firstValueFrom } from "rxjs";

@Injectable({ providedIn: "root" })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly ui = inject(UiStateService);
  private readonly base = "/api/v1/";
  async request(path: string, method = "GET", body?: any): Promise<any> {
    this.ui.busy++;
    this.ui.error = "";
    this.ui.markForCheck();
    try {
      return await firstValueFrom(
        this.http.request(method, this.base + path, { body }),
      );
    } catch (e: any) {
      this.ui.error =
        e.error?.message ||
        "Could not reach the server. Check your connection and retry.";
      throw e;
    } finally {
      this.ui.busy--;
      this.ui.markForCheck();
    }
  }
}
