import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { UtilisateurService } from '../../../core/services/utilisateur.service';
import { Utilisateur, Role } from '../../../core/models/utilisateur.model';

@Component({
  selector: 'app-gerer-utilisateurs',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './gerer-utilisateurs.component.html'
})
export class GererUtilisateursComponent implements OnInit {
  private utilisateurService = inject(UtilisateurService);
  private fb = inject(FormBuilder);

  utilisateurs = signal<Utilisateur[]>([]);
  loading = signal(true);
  saving = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  selectedUser = signal<Utilisateur | null>(null);
  searchTerm = signal('');
  filterRole = signal('');

  form: FormGroup = this.fb.group({
    nom: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    mdp: [''],
    role: ['CLIENT', Validators.required]
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.utilisateurService.getAll().subscribe({
      next: (data) => { this.utilisateurs.set(data); this.loading.set(false); },
      error: () => { this.loading.set(false); this.errorMsg.set('Erreur de chargement.'); }
    });
  }

  get filteredUsers() {
    return this.utilisateurs().filter(u => {
      const matchSearch =
        u.nom.toLowerCase().includes(this.searchTerm().toLowerCase()) ||
        u.email.toLowerCase().includes(this.searchTerm().toLowerCase());
      const matchRole = this.filterRole()
        ? u.role.toUpperCase() === this.filterRole().toUpperCase()
        : true;
      return matchSearch && matchRole;
    });
  }

  openEditModal(user: Utilisateur): void {
    this.selectedUser.set(user);
    this.form.patchValue({
      nom: user.nom,
      email: user.email,
      role: user.role.toUpperCase(),
      mdp: ''
    });
    this.form.get('mdp')?.clearValidators();
    this.form.get('mdp')?.updateValueAndValidity();
  }

  openAddModal(): void {
    this.selectedUser.set(null);
    this.form.reset({ role: 'CLIENT' }); 
    this.form.get('mdp')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.get('mdp')?.updateValueAndValidity();
  }

  saveUser(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const data = { ...this.form.value };
    if (!data.mdp) delete data.mdp;

    const obs = this.selectedUser()
      ? this.utilisateurService.update(this.selectedUser()!.id, data)
      : this.utilisateurService.create(data);

    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.successMsg.set(this.selectedUser() ? 'Utilisateur modifié.' : 'Utilisateur ajouté.');
        this.loadUsers();
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err.error?.message || 'Erreur.');
      }
    });
  }

  deleteUser(id: string): void {
    if (!confirm('Confirmer la suppression ?')) return;
    this.utilisateurService.delete(id).subscribe({
      next: () => {
        this.utilisateurs.update(list => list.filter(u => u.id !== id));
        this.successMsg.set('Utilisateur supprimé.');
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: () => this.errorMsg.set('Erreur lors de la suppression.')
    });
  }

  getRoleBadge(role: string): string {
    switch (role.toUpperCase()) { 
      case 'ADMIN': return 'danger';
      case 'VENDEUR': return 'warning';
      default: return 'success';
    }
  }
}