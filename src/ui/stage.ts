// What the players act on. Each place will bring its own stage, in 3D. The screens around it do not change.
import type { CampaignAction, CampaignState } from '../game/campaign.ts';

export interface Stage {
  /** Displays the current puzzle and its values. */
  show(state: CampaignState): void;
  /** False while a panel covers the game: nothing must react. */
  setActive(isActive: boolean): void;
}

export type CreateStage = (root: HTMLElement, dispatch: (action: CampaignAction) => void) => Stage;
