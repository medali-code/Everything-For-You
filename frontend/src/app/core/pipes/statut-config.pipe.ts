import { Pipe, PipeTransform } from '@angular/core';
import { Reclamation, STATUT_CONFIG } from '../../core/models/reclamation.model';


@Pipe({
  name:       'statutConfig',
  standalone: true,
  pure:       true,
})
export class StatutConfigPipe implements PipeTransform {
  transform(r: Reclamation) {
    return STATUT_CONFIG[r.statut] ?? STATUT_CONFIG['en attente'];
  }
}