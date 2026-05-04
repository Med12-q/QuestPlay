import { useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { useListStories, useViewStory, getListStoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";

interface Story {
  id: number;
  mediaUrl: string;
  mediaType: string;
  caption?: string | null;
  isViewed: boolean;
  author: { id: number; username: string; displayName: string; avatarUrl?: string | null; isVerified: boolean };
}

interface StoryGroup {
  user: { id: number; username: string; displayName: string; avatarUrl?: string | null; isVerified: boolean };
  stories: Story[];
  hasUnviewed: boolean;
}

export function StoryBar() {
  const { user } = useAuth();
  const { data: storyGroups = [] } = useListStories({
    query: { queryKey: getListStoriesQueryKey(), enabled: !!user }
  });
  const [viewingGroup, setViewingGroup] = useState<number | null>(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const queryClient = useQueryClient();
  const viewMutation = useViewStory();

  const groups = storyGroups as StoryGroup[];

  const openStory = (groupIdx: number) => {
    setViewingGroup(groupIdx);
    setStoryIdx(0);
    const story = groups[groupIdx]?.stories[0];
    if (story && !story.isViewed) {
      viewMutation.mutate({ storyId: story.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListStoriesQueryKey() })
      });
    }
  };

  const closeStory = () => { setViewingGroup(null); setStoryIdx(0); };

  const nextStory = () => {
    if (viewingGroup === null) return;
    const group = groups[viewingGroup];
    if (storyIdx < group.stories.length - 1) {
      const newIdx = storyIdx + 1;
      setStoryIdx(newIdx);
      const story = group.stories[newIdx];
      if (!story.isViewed) {
        viewMutation.mutate({ storyId: story.id }, {
          onSuccess: () => queryClient.invalidateQueries({ queryKey: getListStoriesQueryKey() })
        });
      }
    } else if (viewingGroup < groups.length - 1) {
      setViewingGroup(viewingGroup + 1);
      setStoryIdx(0);
    } else {
      closeStory();
    }
  };

  const prevStory = () => {
    if (viewingGroup === null) return;
    if (storyIdx > 0) setStoryIdx(storyIdx - 1);
    else if (viewingGroup > 0) { setViewingGroup(viewingGroup - 1); setStoryIdx(0); }
  };

  if (groups.length === 0) return null;

  const currentGroup = viewingGroup !== null ? groups[viewingGroup] : null;
  const currentStory = currentGroup?.stories[storyIdx];

  return (
    <>
      {/* Story thumbnails */}
      <div className="flex items-center gap-4 overflow-x-auto pb-3 scrollbar-hide px-4" data-testid="story-bar">
        {groups.map((group, i) => (
          <button
            key={group.user.id}
            onClick={() => openStory(i)}
            className="flex flex-col items-center gap-1.5 flex-shrink-0"
            data-testid={`story-item-${group.user.id}`}
          >
            <div className={group.hasUnviewed ? "story-ring p-[2px]" : "story-ring-viewed p-[2px]"}>
              <Avatar src={group.user.avatarUrl} name={group.user.displayName} size="md" className="ring-2 ring-background" />
            </div>
            <span className="text-xs text-muted-foreground max-w-[56px] truncate">{group.user.username}</span>
          </button>
        ))}
      </div>

      {/* Story viewer */}
      <AnimatePresence>
        {viewingGroup !== null && currentStory && currentGroup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex items-center justify-center"
          >
            {/* Progress bars */}
            <div className="absolute top-4 left-4 right-4 flex gap-1 z-10">
              {currentGroup.stories.map((s, i) => (
                <div key={s.id} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-100"
                    style={{ width: i < storyIdx ? "100%" : i === storyIdx ? "50%" : "0%" }}
                  />
                </div>
              ))}
            </div>

            {/* Header */}
            <div className="absolute top-8 left-4 right-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <Avatar src={currentGroup.user.avatarUrl} name={currentGroup.user.displayName} size="sm" />
                <span className="text-white font-semibold text-sm">{currentGroup.user.username}</span>
              </div>
              <button onClick={closeStory} className="text-white p-1" data-testid="story-close">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Image */}
            <img
              src={currentStory.mediaUrl}
              alt="Story"
              className="max-h-screen max-w-full object-contain"
              onError={(e) => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${currentStory.id}/600/1000`; }}
            />

            {/* Caption */}
            {currentStory.caption && (
              <div className="absolute bottom-8 left-4 right-4">
                <p className="text-white text-sm text-center bg-black/40 backdrop-blur-sm rounded-xl p-3">{currentStory.caption}</p>
              </div>
            )}

            {/* Navigation */}
            <button onClick={prevStory} className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-white" data-testid="story-prev">
              <ChevronLeft className="w-8 h-8" />
            </button>
            <button onClick={nextStory} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white" data-testid="story-next">
              <ChevronRight className="w-8 h-8" />
            </button>

            {/* Tap zones */}
            <div className="absolute inset-0 flex">
              <div className="flex-1" onClick={prevStory} />
              <div className="flex-1" onClick={nextStory} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
