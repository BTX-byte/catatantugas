CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`reminder_id` text NOT NULL,
	`task_id` text NOT NULL,
	`message` text NOT NULL,
	`dismissed` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`reminder_id`) REFERENCES `reminders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade
);
