import { importProvidersFrom } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideHttpClient } from "@angular/common/http";
import { LucideAngularModule } from "lucide-angular";
import { icons } from "./app/core/icons";
import { AppComponent } from "./app/app.component";
bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(),
    importProvidersFrom(LucideAngularModule.pick(icons)),
  ],
});
