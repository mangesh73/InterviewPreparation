import { Injectable } from "@angular/core";
import { Subject } from "rxjs";

@Injectable({ providedIn: "root" })
export class SessionService {
  test: any;
  index = 0;
  saveState = "Saved";
  timer = "";
  offset = 0;
  writing?: Promise<void>;
  pending = false;
  changes = new Subject<void>();
  locking = false;
  get active() {
    return this.test?.status === "ACTIVE";
  }
  get current() {
    return this.test?.questions[this.index];
  }
  get answered() {
    return this.test?.questions.filter((q: any) => q.answer.trim()).length;
  }
  get flagged() {
    return this.test.questions.filter((q: any) => q.review).length;
  }
}
