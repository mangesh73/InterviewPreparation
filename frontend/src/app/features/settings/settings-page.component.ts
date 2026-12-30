import { Component, inject } from "@angular/core";
import { ArchiveService } from "./archive.service";
import { NavigationService } from "../../core/navigation.service";

@Component({
  selector: "prep-settings-page",
  imports: [],
  templateUrl: "./settings-page.component.html",
})
export class SettingsPageComponent {
  readonly archivePanel = inject(ArchiveService);
  readonly navState = inject(NavigationService);
}
