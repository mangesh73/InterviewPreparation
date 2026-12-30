import { Page, menu } from "./pages";
import { UiStateService } from "./ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "./api.service";
import { QuestionListService } from "../features/questions/question-list.service";
import { SessionService } from "../features/tests/session.service";
import { Subject } from "rxjs";

@Injectable({ providedIn: "root" })
export class NavigationService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  private readonly list = inject(QuestionListService);
  private readonly session = inject(SessionService);
  readonly navigated = new Subject<Page>();
  readonly pages = Page;
  readonly menu = menu;
  page = Page.Dashboard;
  get title() {
    return this.menu[this.page].title;
  }
  collapsed = innerWidth < 900;
  dark = localStorage.getItem("theme") === "dark";
  go(page: Page) {
    if (this.session.active && page !== Page.Test) {
      this.ui.error = "Save and leave the test first.";
      return;
    }
    if (innerWidth < 900) this.collapsed = true;
    this.page = page;
    const { path, title } = this.menu[page];
    if (location.hash !== path) history.pushState(null, "", path);
    document.title = title + " · InterviewPrep Hub";
    this.ui.error = "";
    if (!this.session.active) this.session.test = null;
    this.navigated.next(page);
    if (page === Page.QuestionBank || page === Page.Important) {
      this.list.filter =
        page === Page.Important ? { special: "Important" } : {};
      this.list.apply();
    }

    window.scrollTo(0, 0);
  }
  bank(f: any = {}) {
    this.go(Page.QuestionBank);
    this.list.filter = { ...f };
    this.list.apply();
  }
  route() {
    const current = this.menu.find((item) => item.path === location.hash);
    if (!this.session.active) this.go(current?.page ?? Page.Dashboard);
  }
  search = "";
  theme() {
    this.dark = !this.dark;
    localStorage.setItem("theme", this.dark ? "dark" : "light");
  }
  runSearch() {
    if (this.session.active) return;
    this.bank({ search: this.search });
    this.search = "";
  }
}
