import { useNavigate } from 'react-router';
import { AppGlyph } from '../apps/app-glyph';
import { useAppsStore } from '../apps/apps-store';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../components/ui/command';
import { Dialog, DialogContent, DialogTitle } from '../components/ui/dialog';
import { COMMAND_GROUPS } from './command-registry';
import type { PaletteCommand } from './command-registry';
import { usePaletteStore } from './palette-store';
import { useCommands } from './use-commands';

const AppIcon = ({ folder }: { readonly folder: string }) => {
  const app = useAppsStore((state) => state.apps?.find((each) => each.folder === folder));
  if (!app) return null;
  return <AppGlyph icon={app.icon} color={app.color} />;
};

interface PaletteItemProps {
  readonly command: PaletteCommand;
  readonly onSelect: () => void;
}

const PaletteItem = ({ command, onSelect }: PaletteItemProps) => {
  const keywords = [...(command.keywords ?? []), ...(command.hint ? [command.hint] : [])];
  return (
    <CommandItem value={command.title} keywords={keywords} onSelect={onSelect}>
      {command.appFolder !== undefined && <AppIcon folder={command.appFolder} />}
      {command.icon && (
        <span className="flex w-6 shrink-0 justify-center text-muted">
          <command.icon size={16} aria-hidden="true" />
        </span>
      )}
      <span className="flex-1">{command.title}</span>
      {command.hint && <span className="text-xs font-medium text-muted">{command.hint}</span>}
    </CommandItem>
  );
};

interface PaletteGroupsProps {
  readonly commands: readonly PaletteCommand[];
  readonly onRun: (command: PaletteCommand) => void;
}

const PaletteGroups = ({ commands, onRun }: PaletteGroupsProps) => {
  return COMMAND_GROUPS.map((group) => {
    const inGroup = commands.filter((command) => command.group === group);
    if (inGroup.length === 0) return null;
    return (
      <CommandGroup key={group} heading={group}>
        {inGroup.map((command) => (
          <PaletteItem
            key={command.id}
            command={command}
            onSelect={() => {
              onRun(command);
            }}
          />
        ))}
      </CommandGroup>
    );
  });
};

export const CommandPalette = () => {
  const isOpen = usePaletteStore((state) => state.isOpen);
  const setOpen = usePaletteStore((state) => state.setOpen);
  const commands = useCommands();
  const navigate = useNavigate();

  const runCommand = (command: PaletteCommand) => {
    setOpen(false);
    void command.run({
      navigate: (to) => {
        void navigate(to);
      },
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent>
        <DialogTitle>Command palette</DialogTitle>
        <Command label="Command palette">
          <CommandInput placeholder="Jump to a page or run an action…" />
          <CommandList>
            <CommandEmpty>No matching commands.</CommandEmpty>
            <PaletteGroups commands={commands} onRun={runCommand} />
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
};
