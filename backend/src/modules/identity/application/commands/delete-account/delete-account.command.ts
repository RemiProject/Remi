import { Command } from '@nestjs/cqrs';

/** Delete the signed-in user's account after confirming their password or linked Google identity. */
export class DeleteAccountCommand extends Command<void> {
  constructor(public readonly userId: string, public readonly password?: string,
    public readonly challenge?: string, public readonly idToken?: string) {
    super();
  }
}
