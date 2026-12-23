import { useNavigate } from 'react-router';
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
import { useCommands } from './use-commands';

interface CommandPaletteProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
}

export const CommandPalette = ({ isOpen, onOpenChange }: CommandPaletteProps) => {
  const commands = useCommands();
  const navigate = useNavigate();

  const runCommand = (command: PaletteCommand) => {
    onOpenChange(false);
    void command.run({
      navigate: (to) => {
        void navigate(to);
      },
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Command palette</DialogTitle>
        <Command label="Command palette">
          <CommandInput placeholder="Jump to a page or run an action…" />
          <CommandList>
            <CommandEmpty>No matching commands.</CommandEmpty>
            {COMMAND_GROUPS.map((group) => {
              const inGroup = commands.filter((command) => command.group === group);
              if (inGroup.length === 0) return null;
              return (
                <CommandGroup key={group} heading={group}>
                  {inGroup.map((command) => (
                    <CommandItem
                      key={command.id}
                      value={command.title}
                      keywords={[
                        ...(command.keywords ?? []),
                        ...(command.hint ? [command.hint] : []),
                      ]}
                      onSelect={() => {
                        runCommand(command);
                      }}
                    >
                      {command.icon && <command.icon size={16} aria-hidden="true" />}
                      <span className="flex-1">{command.title}</span>
                      {command.hint && (
                        <span className="font-mono text-[11px] text-muted">{command.hint}</span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
};
