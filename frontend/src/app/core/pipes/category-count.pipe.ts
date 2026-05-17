import { Pipe, PipeTransform } from '@angular/core';
import { Produit, TypeCategory } from '../models/produit.model';

@Pipe({
  name: 'categoryCount',
  standalone: true,
  pure: false,
})
export class CategoryCountPipe implements PipeTransform {
  transform(produits: Produit[], category: TypeCategory): number {
    return produits.filter(p => p.category === category).length;
  }
}