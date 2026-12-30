import { Injectable } from "@angular/core";
import { Subject } from "rxjs";

@Injectable({ providedIn: "root" })
export class UiStateService {
  readonly updates = new Subject<void>();
  markForCheck() {
    this.updates.next();
  }
  error = "";
  message = "";
  busy = 0;
  notify(msg: string) {
    this.message = msg;
    setTimeout(() => {
      if (this.message === msg) {
        this.message = "";
        this.markForCheck();
      }
    }, 4000);
  }
}
