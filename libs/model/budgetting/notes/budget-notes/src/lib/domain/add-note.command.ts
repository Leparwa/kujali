/**
 * Command representing the intent to add a note to a specific budget.
 */
export class AddNoteToBudgetCommand {
  constructor(
    public readonly budgetId: string,
    public readonly content: string,
    public readonly authorId: string,
    public readonly timestamp: Date = new Date()
  ) {}
}

/**
 * Result of the add note operation
 */
export interface AddNoteToBudgetResult {
  success: boolean;
  noteId?: string;
  error?: string;
}

/**
 * Generic command handler interface for CQRS pattern
 */
export interface ICommandHandler<TCommand> {
  execute(command: TCommand): Promise<void>;
}