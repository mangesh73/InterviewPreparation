import { RoadmapModuleComponent } from "./roadmap-module.component";
import { Component, inject } from "@angular/core";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { RoadmapService } from "./roadmap.service";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";

@Component({
  styleUrl: "./learning-roadmap.component.scss",
  selector: "prep-learning-roadmap",
  imports: [RoadmapModuleComponent, FormsModule, LucideAngularModule],
  templateUrl: "./learning-roadmap.component.html",
})
export class LearningRoadmapComponent {
  readonly fields = inject(QuestionFieldsService);
  readonly outline = inject(RoadmapService);
}
