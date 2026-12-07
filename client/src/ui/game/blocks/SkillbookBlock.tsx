import type { AvatarInventory } from '../../../api/http.js';
import type { InventoryPickMode } from './InventoryBlock.js';
import { SolutionGridOverlay } from './SolutionGridOverlay.js';

export function SkillbookBlock({
  inventory,
  visible,
  onClose,
  pick = null,
}: {
  inventory: AvatarInventory | undefined;
  visible: boolean;
  onClose?: () => void;
  pick?: InventoryPickMode | null;
}) {
  return (
    <SolutionGridOverlay
      ariaLabel="Skillbook"
      emptyText={pick?.emptyText ?? 'Your skillbook is empty.'}
      inventory={inventory}
      inventoryType={1}
      panelTitle={pick?.title ?? 'Skillbook'}
      scrollDataAttribute="skillbook-scroll"
      sourceContainer="spellbook"
      visible={visible}
      onClose={onClose}
      pickIds={pick?.pickIds}
      onPick={pick?.onPick}
    />
  );
}

export default SkillbookBlock;
