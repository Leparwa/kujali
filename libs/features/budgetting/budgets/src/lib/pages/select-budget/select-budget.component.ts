import { Component, OnInit, ViewChild inject, signal, computed, effect } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { cloneDeep as ___cloneDeep, flatMap as __flatMap } from 'lodash';
import { Observable, combineLatest, map, tap } from 'rxjs';

import { Logger } from '@iote/bricks-angular';

import { Budget, BudgetRecord, BudgetStatus, OrgBudgetsOverview } from '@app/model/finance/planning/budgets';

import { BudgetsStore, OrgBudgetsStore } from '@app/state/finance/budgetting/budgets';

import { CreateBudgetModalComponent } from '../../components/create-budget-modal/create-budget-modal.component';


@Component({
  selector: 'app-select-budget',
  templateUrl: './select-budget.component.html',
  styleUrls: ['./select-budget.component.scss', 
              '../../components/budget-view-styles.scss'],
})
/** List of all active budgets on the system. */
export class SelectBudgetPageComponent implements OnInit
{

  private _orgBudgets$$ = inject(OrgBudgetsStore);
  private _budgets$$ = inject(BudgetsStore);
  private _dialog = inject(MatDialog);
  private _logger = inject(Logger);

// refactored to signals
  overview = signal<OrgBudgetsOverview | null>(null);
  sharedBudgets = signal<any[]>([]);
  showFilter = signal(false);


  allBudgets = computed(() => {
    const overview = this.overview();
    const sharedBudgets = this.sharedBudgets();
    
    if (!overview || !sharedBudgets) {
      return { overview: [], budgets: [] };
    }

    const flattenedOverview = __flatMap(overview);
    const flattenedBudgets = __flatMap(sharedBudgets);
    
    const transformedBudgets = flattenedBudgets.map((budget: any) => {
      budget['endYear'] = budget.startYear + budget.duration - 1;
      return budget;
    });

    return {
      overview: flattenedOverview,
      budgets: transformedBudgets
    };
  });

  private _dataEffect = effect(() => {
  const overview$ = this._orgBudgets$$.get();
  const sharedBudgets$ = this._budgets$$.get();

  const subscription = combineLatest([overview$, sharedBudgets$])
    .pipe(map(([overview, budgets]) => ({ overview, budgets })))
    .subscribe({
      next: ({ overview, budgets }) => {
        this.overview.set(overview);
        this.sharedBudgets.set(budgets);
      },
      error: (error) => {
        this._logger.error(() => `Error loading budget data: ${error}`);
      }
    });

  return () => subscription.unsubscribe();
});
  
  ngOnInit() {
  }

  // Add this effect to handle observable streams

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    // this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  fieldsFilter(value: (Invoice) => boolean) {    
    // this.filter$$.next(value);
  }

  toogleFilter(value) {
    // this.showFilter = value
  }

  openDialog(parent : Budget | false): void 
  {
    const dialog = this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false
    });

    dialog.afterClosed().subscribe(() => {
      // Dialog after action
    })
  }

  /** 
   * @TODO - Review and fix
   * Returns true if the budget can be activated */
  canPromote(record: BudgetRecord) {
    // Get's set on Budget Read from user privileges and budget status.
    return (record.budget as any).canBeActivated;
  }

  /** Activate budget -> Promote to be used in  */
  setActive(record: BudgetRecord) 
  {
    const toSave = ___cloneDeep(record.budget);

    // Clean up budget record values.
    delete (toSave as any).canBeActivated;
    delete (toSave as any).access;

    // Set Active
    toSave.status = BudgetStatus.InUse;

    (<any> record).updating = true;
    // Fire update
    this._budgets$$.update(toSave)
      .subscribe(() => {
        (<any> record).updating = false;
        this._logger.log(() => `Updated Budget with id ${toSave.id}. Set as an active budget for this org.`) 
      });
  }
}