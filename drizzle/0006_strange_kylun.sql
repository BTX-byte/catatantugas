CREATE TABLE `complaint_updates` (
	`id` text PRIMARY KEY NOT NULL,
	`complaint_id` text NOT NULL,
	`note` text NOT NULL,
	`status_change` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON UPDATE no action ON DELETE cascade
);
