import { Component, inject, Input } from "@angular/core";
import type { Lesson } from "./roadmap";
import { PracticeService } from "../tests/practice.service";
import { RoadmapService } from "./roadmap.service";
import { TopicCardComponent } from "./topic-card.component";

@Component({
  selector: "prep-roadmap-module",
  styles: [":host{display:contents}"],
  templateUrl: "./roadmap-module.component.html",
  styleUrl: "./roadmap-module.component.scss",
  imports: [TopicCardComponent],
})
export class RoadmapModuleComponent {
  @Input({ required: true }) technology!: Lesson;
  @Input({ required: true }) module!: Lesson;
  readonly exam = inject(PracticeService);
  readonly outline = inject(RoadmapService);
}
