import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, filter } from 'rxjs/operators';
import Swal from 'sweetalert2';
import { ReclamationService } from '../../../core/services/reclamation.service';
import { ProduitService }     from '../../../core/services/produit.service';
import { NlpService, SentimentResult } from '../../../core/services/nlp.service';
import { Reclamation, TypeReclamation, STATUT_CONFIG } from '../../../core/models/reclamation.model';
import { StatutConfigPipe } from '../../../core/pipes/statut-config.pipe';

interface ProduitOption {
  id:     string;
  nom:    string;
  image?: string;
}

@Component({
  selector:    'app-mes-reclamations',
  standalone:  true,
  imports:     [CommonModule, ReactiveFormsModule, StatutConfigPipe],
  templateUrl: './reclamations.component.html',
  styleUrl:    './reclamations.component.css',
})
export class ReclamationsComponent implements OnInit, OnDestroy {

  // ── Services ───────────────────────────────────────────────────────────────
  private svc        = inject(ReclamationService);
  private produitSvc = inject(ProduitService);
  private nlpSvc     = inject(NlpService);
  private fb         = inject(FormBuilder);

  // ── État principal ─────────────────────────────────────────────────────────
  reclamations    = signal<Reclamation[]>([]);
  mesProduits     = signal<ProduitOption[]>([]);
  loading         = signal(true);
  loadingProduits = signal(true);
  saving          = signal(false);
  deleting        = signal<string | null>(null);

  // ── UI ─────────────────────────────────────────────────────────────────────
  successMsg = signal('');
  errorMsg   = signal('');

  // ── NLP sentiment ──────────────────────────────────────────────────────────
  sentiment         = signal<SentimentResult | null>(null);
  analyzingNlp      = signal(false);
  /** true si le backend NLP n'est pas joignable */
  nlpUnavailable    = signal(false);

  private text$     = new Subject<string>();
  private nlpSub!:  Subscription;

  // ── Onglets ────────────────────────────────────────────────────────────────
  formTab = signal<TypeReclamation>('generale');
  listTab = signal<TypeReclamation>('generale');

  // ── Timers ─────────────────────────────────────────────────────────────────
  private msgTimers: ReturnType<typeof setTimeout>[] = [];

  // ── Formulaire ─────────────────────────────────────────────────────────────
  form = this.fb.group({
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
    produitId:   [''],
  });

  // ── Computed ───────────────────────────────────────────────────────────────
  generales   = computed(() => this.reclamations().filter(r => r.type === 'generale'));
  produitRecs = computed(() => this.reclamations().filter(r => r.type === 'produit'));
  listeActive = computed(() =>
    this.listTab() === 'generale' ? this.generales() : this.produitRecs()
  );

  stats = computed(() => {
    const list = this.reclamations();
    return {
      total:    list.length,
      attente:  list.filter(r => r.statut === 'en attente').length,
      enCours:  list.filter(r => r.statut === 'en cours').length,
      resolues: list.filter(r => r.statut === 'resolue').length,
    };
  });

  descriptionCharCount = computed(() =>
    (this.form.get('description')?.value ?? '').length
  );

  isProduitForm  = computed(() => this.formTab() === 'produit');
  emptyListLabel = computed(() => this.listTab() === 'generale' ? 'générale' : 'produit');

  /** Couleur et icône du sentiment courant */
  sentimentConfig = computed(() => {
    const s = this.sentiment();
    if (!s) return null;
    const map = {
      positif: { color: 'var(--success-text)', icon: '😊', label: 'Ton positif', cls: 'success' },
      negatif: { color: 'var(--danger-text)',  icon: '😞', label: 'Ton négatif',  cls: 'danger'  },
      neutre:  { color: 'var(--info-text)',    icon: '😐', label: 'Ton neutre',   cls: 'info'    },
    };
    return map[s.label] ?? map.neutre;
  });

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.loadReclamations();
    this.loadProduits();
    this.initNlpPipeline();
  }

  ngOnDestroy(): void {
    this.msgTimers.forEach(clearTimeout);
    this.nlpSub?.unsubscribe();
    this.text$.complete();
  }

  // ── NLP pipeline ───────────────────────────────────────────────────────────

  /**
   * Analyse le sentiment après 700 ms sans frappe.
   * Ignore les textes < 10 caractères (trop courts pour être significatifs).
   * Gère silencieusement l'indisponibilité du backend NLP.
   */
  private initNlpPipeline(): void {
    this.nlpSub = this.text$.pipe(
      debounceTime(700),
      distinctUntilChanged(),
      filter(text => text.trim().length >= 10),
      switchMap(text => {
        this.analyzingNlp.set(true);
        return this.nlpSvc.analyzeSentiment(text);
      }),
    ).subscribe({
      next: result => {
        this.sentiment.set(result);
        this.analyzingNlp.set(false);
        this.nlpUnavailable.set(false);
      },
      error: () => {
        // Le backend NLP est optionnel : on n'affiche pas d'erreur bloquante
        this.analyzingNlp.set(false);
        this.nlpUnavailable.set(true);
        this.sentiment.set(null);
      },
    });
  }

  /** Appelé depuis le template à chaque frappe dans le textarea */
  onDescriptionInput(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    // Réinitialise le sentiment si le texte devient trop court
    if (value.trim().length < 10) {
      this.sentiment.set(null);
      this.analyzingNlp.set(false);
    }
    this.text$.next(value);
  }

  // ── Chargement ─────────────────────────────────────────────────────────────

  private loadReclamations(): void {
    this.loading.set(true);
    this.svc.getMyReclamations().subscribe({
      next: data => {
        this.reclamations.set(data);
        this.loading.set(false);
      },
      error: err => {
        console.error('Erreur chargement réclamations:', err);
        this.loading.set(false);
        this.showErrorToast('Impossible de charger vos réclamations.');
      },
    });
  }

  private loadProduits(): void {
    this.loadingProduits.set(true);
    this.produitSvc.getAllPublic().subscribe({
      next: data => {
        this.mesProduits.set(
          data
            .filter(p => p._id || (p as any).id)
            .map(p => ({
              id:    (p._id || (p as any).id) as string,
              nom:   p.nom,
              image: p.image ?? undefined,
            }))
        );
        this.loadingProduits.set(false);
      },
      error: () => {
        this.mesProduits.set([]);
        this.loadingProduits.set(false);
      },
    });
  }

  // ── Onglets ────────────────────────────────────────────────────────────────

  setFormTab(tab: TypeReclamation): void {
    this.formTab.set(tab);
    this.form.reset();
    this.clearMessages();
    this.sentiment.set(null);
    this.analyzingNlp.set(false);

    const produitCtrl = this.form.get('produitId');
    if (tab === 'produit') {
      produitCtrl?.setValidators([Validators.required]);
    } else {
      produitCtrl?.clearValidators();
    }
    produitCtrl?.updateValueAndValidity();
  }

  setListTab(tab: TypeReclamation): void {
    this.listTab.set(tab);
  }

  // ── Soumission ─────────────────────────────────────────────────────────────

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    const description = (this.form.value.description ?? '').trim();
    const produitId   = this.form.value.produitId ?? '';
    const type        = this.formTab();

    if (type === 'produit' && !produitId) {
      this.showErrorToast('Veuillez sélectionner un produit.');
      return;
    }

    this.saving.set(true);
    this.clearMessages();

    this.svc.create({
      type,
      description,
      produitId: type === 'produit' ? produitId : null,
    }).subscribe({
      next: created => {
        this.reclamations.update(list => [created, ...list]);
        this.form.reset();
        this.sentiment.set(null);
        this.saving.set(false);
        this.showSuccessToast('Votre réclamation a été envoyée avec succès.');
        this.listTab.set(type);
      },
      error: err => {
        this.saving.set(false);
        const msg = err?.error?.message ?? 'Une erreur est survenue. Veuillez réessayer.';
        this.showErrorToast(msg);
      },
    });
  }

  // ── Détail (SweetAlert) ────────────────────────────────────────────────────

  async showDetail(r: Reclamation): Promise<void> {
    const cfg = STATUT_CONFIG[r.statut];

    let htmlContent = `<div style="text-align:left;">
      <div style="margin-bottom:1rem;">
        <strong style="color:#d4a853;">Type</strong><br/>
        <span>${r.type === 'produit' ? '📦 Réclamation produit' : '💬 Réclamation générale'}</span>
      </div>`;

    if (r.produit) {
      htmlContent += `
        <div style="margin-bottom:1rem;">
          <strong style="color:#d4a853;">Produit concerné</strong><br/>
          <div style="display:flex;align-items:center;gap:10px;">
            ${r.produit.image ? `<img src="${r.produit.image}" style="width:50px;height:50px;object-fit:cover;border-radius:8px;" />` : ''}
            <span>${r.produit.nom}</span>
          </div>
        </div>`;
    }

    htmlContent += `
      <div style="margin-bottom:1rem;">
        <strong style="color:#d4a853;">Description</strong><br/>
        <div style="background:rgba(255,255,255,.05);padding:12px;border-radius:8px;margin-top:5px;">
          ${r.description}
        </div>
      </div>`;

    if (r.reponseAdmin) {
      htmlContent += `
        <div style="margin-bottom:1rem;">
          <strong style="color:#3cd282;">📝 Réponse de l'équipe</strong><br/>
          <div style="background:rgba(60,210,130,.1);padding:12px;border-radius:8px;margin-top:5px;border-left:3px solid #3cd282;">
            ${r.reponseAdmin}
          </div>
        </div>`;
    }

    if (r.createdAt) {
      const date = new Date(r.createdAt);
      htmlContent += `
        <div style="margin-bottom:1rem;">
          <strong style="color:#d4a853;">Date de création</strong><br/>
          <span>${date.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' })} à ${date.toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' })}</span>
        </div>`;
    }

    htmlContent += '</div>';

    const result = await Swal.fire({
      title:              `Réclamation #${this.getId(r)}`,
      html:               htmlContent,
      icon:               'info',
      iconColor:          cfg.color === 'warning' ? '#ffbe3c' : cfg.color === 'info' ? '#50a0ff' : '#3cd282',
      confirmButtonText:  'Fermer',
      confirmButtonColor: '#d4a853',
      showCancelButton:   this.canDelete(r),
      cancelButtonText:   '🗑️ Supprimer',
      cancelButtonColor:  '#ff5064',
      background:         '#12121a',
      color:              '#ffffff',
      customClass: { popup: 'swal-dark-theme', title: 'swal-title', htmlContainer: 'swal-html' },
    });

    if (result.isDismissed && result.dismiss === Swal.DismissReason.cancel) {
      await this.confirmDelete(r);
    }
  }

  // ── Suppression ────────────────────────────────────────────────────────────

  async confirmDelete(r: Reclamation): Promise<void> {
    const result = await Swal.fire({
      title:              '⚠️ Supprimer cette réclamation ?',
      html:               `<p>Cette action est <strong>irréversible</strong>.</p>
                           <p>La réclamation <strong style="color:#d4a853;">#${this.getId(r)}</strong> sera définitivement supprimée.</p>`,
      icon:               'warning',
      showCancelButton:   true,
      confirmButtonText:  'Oui, supprimer',
      cancelButtonText:   'Annuler',
      confirmButtonColor: '#ff5064',
      cancelButtonColor:  '#6c757d',
      background:         '#12121a',
      color:              '#ffffff',
    });
    if (result.isConfirmed) await this.executeDeleteWithToast(r);
  }

  async executeDeleteWithToast(r: Reclamation): Promise<void> {
    const id = this.getFullId(r);
    this.deleting.set(id);

    this.svc.deleteReclamation(id).subscribe({
      next: () => {
        this.reclamations.update(list => list.filter(x => this.getFullId(x) !== id));
        this.deleting.set(null);
        this.showSuccessToast('Réclamation supprimée avec succès.');
      },
      error: err => {
        this.deleting.set(null);
        this.showErrorToast(err?.error?.message ?? 'Impossible de supprimer cette réclamation.');
      },
    });
  }

  // ── Toasts ─────────────────────────────────────────────────────────────────

  private showSuccessToast(message: string): void {
    Swal.fire({
      title: 'Succès !', text: message, icon: 'success',
      toast: true, position: 'top-end', showConfirmButton: false,
      timer: 3000, timerProgressBar: true,
      background: '#12121a', color: '#ffffff',
    });
  }

  private showErrorToast(message: string): void {
    Swal.fire({
      title: 'Erreur', text: message, icon: 'error',
      toast: true, position: 'top-end', showConfirmButton: false,
      timer: 4000, timerProgressBar: true,
      background: '#12121a', color: '#ffffff',
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  canDelete(r: Reclamation):  boolean { return r.statut === 'en attente'; }
  getId(r: Reclamation):      string  { return (r._id || r.id || '').slice(0, 8); }
  getFullId(r: Reclamation):  string  { return r._id || r.id || ''; }
  getDate(r: Reclamation)             { return r.createdAt || null; }
  isDeleting(r: Reclamation): boolean { return this.deleting() === this.getFullId(r); }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.invalid && (field.touched || field.dirty) : false;
  }

  resetForm(): void {
    this.form.reset({ description: '', produitId: '' });
    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.sentiment.set(null);
    this.analyzingNlp.set(false);
    this.clearMessages();
  }

  private clearMessages(): void {
    this.successMsg.set('');
    this.errorMsg.set('');
  }
}