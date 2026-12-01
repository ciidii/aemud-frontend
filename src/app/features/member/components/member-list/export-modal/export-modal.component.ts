import {ChangeDetectionStrategy, Component, computed, EventEmitter, inject, Input, Output, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {LucideDownload, LucideFileSpreadsheet, LucideFileText} from '@lucide/angular';
import {firstValueFrom} from 'rxjs';
import {SearchParams} from '../../../../../core/models/SearchParams';
import {
  ColumnExport,
  ExportFormat,
  MemberExportRequestDto,
} from '../../../../../core/models/member-export-request.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {
  UiButtonDirective,
  UiChoiceCardComponent,
  UiModalComponent,
  UiSectionComponent,
} from '../../../../../shared/ui';
import {MemberHttpService} from '../../../services/member.http.service';
import {MemberStateService} from '../../../services/member.state.service';

interface ColumnDefinition {
  id: string;
  label: string;
}

const GROUPED_COLUMNS_DATA: { groupTitle: string; columns: ColumnDefinition[] }[] = [
  {
    groupTitle: 'Statut & Identification',
    columns: [
      { id: 'memberNumber', label: 'Matricule Officiel (AEMUD-YYYY-XXXXX)' },
      { id: 'status', label: 'Statut du Membre (Actif / Alumni)' },
    ],
  },
  {
    groupTitle: 'Informations Personnelles',
    columns: [
      { id: 'personalInfo.name', label: 'Nom' },
      { id: 'personalInfo.firstname', label: 'Prénom' },
      { id: 'personalInfo.nationality', label: 'Nationalité' },
      { id: 'personalInfo.gender', label: 'Genre' },
      { id: 'personalInfo.birthday', label: 'Date de Naissance' },
      { id: 'personalInfo.maritalStatus', label: 'État Civil' },
    ],
  },
  {
    groupTitle: 'Informations de Contact',
    columns: [
      { id: 'contactInfo.numberPhone', label: 'Téléphone' },
      { id: 'contactInfo.email', label: 'Email' },
    ],
  },
  {
    groupTitle: 'Réseau Alumni & Professionnel',
    columns: [
      { id: 'alumniProfile.graduationYear', label: 'Promotion / Année de Sortie' },
      { id: 'alumniProfile.lastDegreeObtained', label: 'Dernier Diplôme Obtenu' },
      { id: 'alumniProfile.currentProfession', label: 'Profession Actuelle' },
      { id: 'alumniProfile.companyOrInstitution', label: 'Entreprise / Institution' },
      { id: 'alumniProfile.industrySector', label: "Secteur d'Activité" },
      { id: 'alumniProfile.residenceCity', label: 'Ville de Résidence' },
      { id: 'alumniProfile.residenceCountry', label: 'Pays de Résidence' },
      { id: 'alumniProfile.supportInterests', label: 'Intérêts & Mécénat' },
    ],
  },
  {
    groupTitle: 'Cursus Académique (Étudiant)',
    columns: [
      { id: 'academicInfo.institutionName', label: 'Établissement' },
      { id: 'academicInfo.studiesDomain', label: "Domaine d'études" },
      { id: 'academicInfo.studiesLevel', label: "Niveau d'études" },
      { id: 'bourse.libelle', label: 'Type de Bourse' },
    ],
  },
  {
    groupTitle: "Informations d'Adhésion & Engagements",
    columns: [
      { id: 'membershipInfo.legacyInstitution', label: 'Ancien Établissement' },
      { id: 'membershipInfo.bacSeries', label: 'Série du BAC' },
      { id: 'membershipInfo.yearOfBac', label: 'Année du BAC' },
      { id: 'clubs', label: 'Clubs' },
      { id: 'commissions', label: 'Commissions' },
    ],
  },
  {
    groupTitle: 'Adresse',
    columns: [
      { id: 'addressInfo.addressInDakar', label: 'Adresse à Dakar' },
      { id: 'addressInfo.holidayAddress', label: 'Adresse de Vacances' },
    ],
  },
];

@Component({
  selector: 'app-export-modal',
  templateUrl: './export-modal.component.html',
  styleUrls: ['./export-modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    UiModalComponent,
    UiSectionComponent,
    UiChoiceCardComponent,
    UiButtonDirective,
    LucideFileSpreadsheet,
    LucideFileText,
    LucideDownload,
  ],
})
export class ExportModalComponent {
  @Input() searchRequest: Partial<SearchParams> | null = {};
  @Output() closed = new EventEmitter<void>();

  readonly groupedColumns = GROUPED_COLUMNS_DATA;
  readonly selectedColumns = signal<Record<string, boolean>>({});
  readonly selectedFormat = signal<'excel' | 'pdf' | 'csv'>('excel');
  readonly isExporting = signal<boolean>(false);

  private readonly memberHttpService = inject(MemberHttpService);
  private readonly toast = inject(ToastService);
  private readonly memberStateService = inject(MemberStateService);

  private readonly selectedMemberIds = toSignal(this.memberStateService.selectedMemberIds$, {
    initialValue: [] as string[],
  });
  readonly selectedCount = computed(() => this.selectedMemberIds().length);
  readonly exportScopeSubtitle = computed(() => {
    const count = this.selectedCount();
    if (count > 0) {
      return `Portée : ${count} membre${count > 1 ? 's' : ''} sélectionné${count > 1 ? 's' : ''}. Choisissez les colonnes et le format.`;
    }
    return 'Portée : liste filtrée du segment actif. Choisissez les colonnes et le format.';
  });

  constructor() {
    this.selectAll();
  }

  selectAll(): void {
    const next: Record<string, boolean> = {};
    this.groupedColumns.forEach(group => {
      group.columns.forEach(col => {
        next[col.id] = true;
      });
    });
    this.selectedColumns.set(next);
  }

  deselectAll(): void {
    const next: Record<string, boolean> = {};
    this.groupedColumns.forEach(group => {
      group.columns.forEach(col => {
        next[col.id] = false;
      });
    });
    this.selectedColumns.set(next);
  }

  toggleColumn(columnId: string): void {
    this.selectedColumns.update(curr => ({
      ...curr,
      [columnId]: !curr[columnId],
    }));
  }

  async onExport(): Promise<void> {
    this.isExporting.set(true);
    const memberIds = await firstValueFrom(this.memberStateService.selectedMemberIds$);
    const colMap = this.selectedColumns();
    const columns: ColumnExport[] = this.groupedColumns
      .flatMap(g => g.columns)
      .filter(c => colMap[c.id])
      .map(c => ({ key: c.id, header: c.label }));

    if (columns.length === 0) {
      this.toast.warning('Veuillez sélectionner au moins une colonne à exporter.');
      this.isExporting.set(false);
      return;
    }

    const request: MemberExportRequestDto = {
      format: this.selectedFormat().toUpperCase() as ExportFormat,
      columns,
      searchRequest: {
        ...this.searchRequest,
        rpp: 10000,
        page: 1,
      },
      memberIds,
    };

    this.memberHttpService.exportMembers(request).subscribe({
      next: response => {
        const contentDisposition = response.headers.get('content-disposition');
        let filename = 'members-export.dat';
        if (contentDisposition) {
          const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
          const matches = filenameRegex.exec(contentDisposition);
          if (matches != null && matches[1]) {
            filename = matches[1].replace(/['"]/g, '');
          }
        }

        const blob = new Blob([response.body!], { type: response.headers.get('content-type')! });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        this.toast.success('Exportation réussie — le téléchargement va commencer.');
        this.isExporting.set(false);
        this.closed.emit();
      },
      error: () => {
        this.toast.error("Une erreur est survenue lors de l'exportation.");
        this.isExporting.set(false);
      },
    });
  }
}
