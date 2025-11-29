import { HandlerTools } from '@iote/cqrs';
import { FunctionHandler, FunctionContext } from '@ngfi/functions';

import { AddNoteToBudgetCommand, AddNoteToBudgetResult } from './add-note.command';

// Note interface 
interface BudgetNote {
  id?: string;
  budgetId: string;
  content: string;
  authorId: string;
  timestamp: Date;
}

/**
 * Handler for adding notes to budgets
 */
export class AddNoteToBudgetHandler extends FunctionHandler<AddNoteToBudgetCommand, AddNoteToBudgetResult>
{
  public async execute(command: AddNoteToBudgetCommand, context: FunctionContext, tools: HandlerTools): Promise<AddNoteToBudgetResult>
  {
    tools.Logger.log(() => `[AddNoteToBudgetHandler].execute: Adding note to budget ${command.budgetId}`);

    // Note validations
    if (!command.content || command.content.trim() === '') {
      tools.Logger.error(() => `[AddNoteToBudgetHandler].execute: Note content cannot be empty`);
      return {
        success: false,
        error: 'Note content cannot be empty'
      };
    }
    
    if (!command.budgetId) {
      tools.Logger.error(() => `[AddNoteToBudgetHandler].execute: Budget ID is required`);
      return {
        success: false,
        error: 'Budget ID is required'
      };
    }

    try {
// Access Firestore repository for budget notes collection
    const notesRepo = tools.getRepository<BudgetNote>(`budgets/${command.budgetId}/notes`);

     // Validate repository is available
    if (!notesRepo) {
        tools.Logger.error(() => `[AddNoteToBudgetHandler].execute: Repository factory not available in tools`);
        return {
        success: false,
        error: 'Data access layer not available'
        };
    }

  // Validate repository has required methods
    if (typeof notesRepo.write !== 'function') {
        tools.Logger.error(() => `[AddNoteToBudgetHandler].execute: Repository missing write method`);
        return {
        success: false,
        error: 'Data access method not available'
        };
    }
      
      // CREATE NOTE OBJECT
      const note: BudgetNote = {
        budgetId: command.budgetId,
        content: command.content,
        authorId: command.authorId,
        timestamp: command.timestamp
      };

    // Save note to database with generated ID
      const noteId = `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await notesRepo.write(note, noteId);

      tools.Logger.log(() => `[AddNoteToBudgetHandler].execute: Successfully added note to budget ${command.budgetId}`);
      
      return {
        success: true,
        noteId: noteId
      };

    } catch (error) {
      tools.Logger.error(() => `[AddNoteToBudgetHandler].execute: Failed to add note to budget ${command.budgetId}, ${error}`);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Database operation failed'
      };
    }
  }
}