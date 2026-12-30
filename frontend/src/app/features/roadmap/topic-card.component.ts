import { Component, inject, Input } from "@angular/core";
import type { Lesson } from "./roadmap";
import { InboxService } from "../linkedin/inbox.service";
import { RoadmapService } from "./roadmap.service";
import { LucideAngularModule } from "lucide-angular";
@Component({
  selector: "prep-topic-card",
  styles: [":host{display:contents}"],
  templateUrl: "./topic-card.component.html",
  styleUrl: "./topic-card.component.scss",
  imports: [LucideAngularModule],
})
export class TopicCardComponent {
  @Input({ required: true }) technology!: Lesson;
  @Input({ required: true }) module!: Lesson;
  @Input({ required: true }) topic!: Lesson;
  readonly inbox = inject(InboxService);
  readonly outline = inject(RoadmapService);
}
