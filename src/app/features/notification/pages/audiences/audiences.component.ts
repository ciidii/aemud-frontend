import {ChangeDetectionStrategy, Component, OnInit} from '@angular/core';


@Component({
    selector: 'app-audiences',
    imports: [],
    templateUrl: './audiences.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './audiences.component.scss'
})
export class AudiencesComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
