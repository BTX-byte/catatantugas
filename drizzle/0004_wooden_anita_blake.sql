CREATE TABLE `complaints` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'baru' NOT NULL,
	`incident_date` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `meetings` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`meeting_date` integer NOT NULL,
	`agenda` text,
	`notes` text,
	`decisions` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
