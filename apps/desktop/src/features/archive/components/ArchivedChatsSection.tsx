import { DefaultProjectGlyphIcon } from "@/features/projects/ui";
import { SettingsRow, SettingsSection } from "@/shared/ui";
import { ACTIVE_PROJECT_DELETE_REASON, OFFLINE_HINT, ROUNDED_LIST_CLASS, UNTITLED_CHAT } from "../constants";
import { formatArchivedDate } from "../lib";
import type { ArchiveLoadState, ArchiveProject, ArchivedChat, ArchivedChatGroup } from "../types";
import { ArchiveRowActions } from "./ArchiveRowActions";
import { ArchiveRowsSkeleton } from "./ArchiveSkeleton";
import { DeleteProjectButton } from "./DeleteProjectButton";

interface ArchivedChatsSectionProps {
  readonly groups: readonly ArchivedChatGroup[];
  readonly loadState: ArchiveLoadState;
  readonly activeDir: string | undefined;
  readonly onRestore: (sessionId: string, projectDir: string) => void;
  readonly onDelete: (chat: ArchivedChat, projectDir: string) => void;
  readonly onDeleteProject: (project: ArchiveProject) => void;
}

const TITLE = "Archived chats";

function ChatGroup({
  group,
  activeDir,
  onRestore,
  onDelete,
  onDeleteProject,
}: Omit<ArchivedChatsSectionProps, "groups" | "loadState"> & { readonly group: ArchivedChatGroup }) {
  const { project, chats } = group;
  const blockedReason = project.dir === activeDir ? ACTIVE_PROJECT_DELETE_REASON : undefined;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1 text-xs font-medium text-muted-foreground">
        <DefaultProjectGlyphIcon color={project.tint} className="size-3.5" />
        <span className="min-w-0 truncate">{project.name}</span>
        <span className="tabular-nums">· {chats.length}</span>
        <div className="ml-auto shrink-0">
          <DeleteProjectButton
            label={project.name}
            blockedReason={blockedReason}
            onDelete={() => onDeleteProject(project)}
          />
        </div>
      </div>
      <div className={`divide-y divide-border ${ROUNDED_LIST_CLASS}`}>
        {chats.map((chat) => {
          const title = chat.title || UNTITLED_CHAT;
          return (
            <SettingsRow
              key={chat.id}
              className="pr-0"
              density="compact"
              label={title}
              description={formatArchivedDate(chat.archivedAt) ?? undefined}
              action={
                <ArchiveRowActions
                  label={title}
                  onRestore={() => onRestore(chat.id, project.dir)}
                  onDelete={() => onDelete(chat, project.dir)}
                />
              }
            />
          );
        })}
      </div>
    </div>
  );
}

export function ArchivedChatsSection({ groups, loadState, activeDir, onRestore, onDelete, onDeleteProject }: ArchivedChatsSectionProps) {
  if (loadState === "loading") {
    return (
      <SettingsSection title={TITLE} contentClassName={ROUNDED_LIST_CLASS}>
        <ArchiveRowsSkeleton />
      </SettingsSection>
    );
  }
  if (loadState === "offline" || groups.length === 0) {
    return (
      <SettingsSection title={TITLE}>
        <p className="py-4 text-xs text-muted-foreground">
          {loadState === "offline" ? OFFLINE_HINT : "Archived chats will show here."}
        </p>
      </SettingsSection>
    );
  }
  return (
    <SettingsSection title={TITLE} contentClassName="divide-y-0 space-y-6">
      {groups.map((group) => (
        <ChatGroup
          key={group.project.dir}
          group={group}
          activeDir={activeDir}
          onRestore={onRestore}
          onDelete={onDelete}
          onDeleteProject={onDeleteProject}
        />
      ))}
    </SettingsSection>
  );
}
