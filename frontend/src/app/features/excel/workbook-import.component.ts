import { UiStateService } from "../../core/ui-state.service";
import { Component, inject } from "@angular/core";
import { WorkbookService } from "./workbook.service";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";

@Component({
  selector: "prep-workbook-import",
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: "./workbook-import.component.html",
})
export class WorkbookImportComponent {
  readonly ui = inject(UiStateService);
  readonly excel = inject(WorkbookService);
}
