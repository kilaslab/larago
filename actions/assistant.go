package actions

import (
	"context"
	"strconv"

	"go.laravel.com/db"
)

// DeleteAssistantChats deletes every chat of the user with the assistant. The
// framework's tables have no foreign key to users, so deleting a user must
// call this.
func DeleteAssistantChats(ctx context.Context, userID int64) error {
	owner := strconv.FormatInt(userID, 10)
	for _, table := range []string{"agent_conversation_messages", "agent_conversations"} {
		if _, err := db.Table(table).WhereEq("user_id", owner).Delete(ctx); err != nil {
			return err
		}
	}

	return nil
}

// DeleteOrphanedAssistantMessages deletes the user's messages whose chat is
// gone. The framework saves an answer without checking that its chat still
// exists, so call this after an answer: the chat or the user may have been
// deleted while it streamed.
func DeleteOrphanedAssistantMessages(ctx context.Context, userID int64) error {
	_, err := db.Table("agent_conversation_messages").
		WhereEq("user_id", strconv.FormatInt(userID, 10)).
		WhereNotIn("conversation_id", db.Table("agent_conversations").Select("id")).
		Delete(ctx)

	return err
}
