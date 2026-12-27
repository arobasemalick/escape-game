// What the players act on. The demonstration has a flat one, the real game draws its places in 3D.
// The screens around it do not change.
import type { CampaignAction, CampaignState } from '../game/campaign.ts';

export interface Stage {
  /** Displays the current puzzle and its values. */
  show(state: CampaignState): void;
  /** False while a panel covers the game: nothing must react. */
  setActive(isActive: boolean): void;
  /** Shows what the solved puzzle opens. The story waits until it is over. */
  celebrate(state: CampaignState): Promise<void>;
}

export type CreateStage = (root: HTMLElement, dispatch: (action: CampaignAction) => void) => Promise<Stage>;
