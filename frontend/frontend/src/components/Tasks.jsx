import { useEffect, useState } from "react"
import { NavLink } from "react-router"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import api from "../api"

const taskSchema = z.object({
	title: z.string().trim().min(1, "Title is required"),
	owner: z.string().trim().min(1, "Owner is required"),
	description: z.string().trim().optional(),
	status: z.enum(["To do", "In progress", "Done"]),
})

const statusStyles = {
	"To do": "bg-slate-600",
	"In progress": "bg-blue-800",
	Done: "bg-emerald-700",
}

const activityItems = [
	{ initials: "AM", text: "Alex added a new task", time: "10 minutes ago" },
	{ initials: "JR", text: "Jordan completed a task", time: "35 minutes ago" },
	{ initials: "SK", text: "Sam updated task details", time: "1 hour ago" },
	{ initials: "AM", text: "Alex added a comment", time: "2 hours ago" },
	{ initials: "JR", text: "Jordan joined the workspace", time: "Yesterday" },
]

const Tasks = () => {
	const [tasks, setTasks] = useState([])
	const [statusFilter, setStatusFilter] = useState("All")
	const [search, setSearch] = useState("")
	const [showNewTask, setShowNewTask] = useState(false)
	const [selectedImage, setSelectedImage] = useState(null)
	const [imageInputKey, setImageInputKey] = useState(0)
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState("")
	const [submitError, setSubmitError] = useState("")
	const [isSaving, setIsSaving] = useState(false)
	const [reloadCount, setReloadCount] = useState(0)
	const [taskPrompts, setTaskPrompts] = useState({})
	const [taskSummaries, setTaskSummaries] = useState({})
	const [taskSummaryErrors, setTaskSummaryErrors] = useState({})
	const [summarizingId, setSummarizingId] = useState(null)
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(taskSchema),
		defaultValues: { title: "", owner: "", description: "", status: "To do" },
	})

	useEffect(() => {
		let isCurrent = true

		const loadTasks = async () => {
			setIsLoading(true)
			setLoadError("")
			try {
				const { data } = await api.get("/api/tasks")
				if (!Array.isArray(data)) {
					throw new Error("The tasks API returned an invalid response.")
				}
				if (isCurrent) setTasks(data)
			} catch (error) {
				if (isCurrent) {
					setLoadError(error.response?.data?.message || error.response?.data?.error || error.message || "Unable to load tasks.")
				}
			} finally {
				if (isCurrent) setIsLoading(false)
			}
		}

		loadTasks()
		return () => {
			isCurrent = false
		}
	}, [reloadCount])

	const filters = ["All", "To do", "In progress", "Done"]
	const visibleTasks = tasks.filter((task) => {
		const matchesStatus = statusFilter === "All" || task.status === statusFilter
		const matchesSearch = task.title.toLowerCase().includes(search.trim().toLowerCase())
		return matchesStatus && matchesSearch
	})

	const addTask = async (formValues) => {
		setSubmitError("")
		setIsSaving(true)
		try {
			const taskData = new FormData()
			Object.entries(formValues).forEach(([key, value]) => taskData.append(key, value))
			if (selectedImage) taskData.append("image", selectedImage)

			const { data: createdTask } = await api.post("/api/tasks", taskData)
			setTasks((currentTasks) => [createdTask, ...currentTasks])
			reset()
			setSelectedImage(null)
			setImageInputKey((key) => key + 1)
			setShowNewTask(false)
		} catch (error) {
			setSubmitError(error.response?.data?.message || error.response?.data?.error || error.message || "Unable to save task.")
		} finally {
			setIsSaving(false)
		}
	}

	const handleSummarizeTask = async (task) => {
		const prompt = taskPrompts[task._id]?.trim() || "Summarize this task"
		setTaskSummaryErrors((previous) => ({ ...previous, [task._id]: "" }))
		setSummarizingId(task._id)
		try {
			const { data } = await api.post("/api/ai/analyse", {
				content: `${prompt} (respond in plain text without markdown):\nTitle: ${task.title}\nStatus: ${task.status}\nOwner: ${task.owner}\nDescription: ${task.description || "None"}`,
			})
			if (typeof data?.result !== "string" || !data.result.trim()) {
				throw new Error("The AI service returned an empty summary.")
			}
			setTaskSummaries((prev) => ({ ...prev, [task._id]: data.result }))
		} catch (error) {
			setTaskSummaryErrors((previous) => ({
				...previous,
				[task._id]: error.response?.data?.message || error.message || "Failed to summarize task.",
			}))
		} finally {
			setSummarizingId(null)
		}
	}

	return (
		<div className="min-h-screen bg-[#f7f8fb] text-[#233d62]">
			<header className="border-b border-[#aab5c5] bg-white">
				<div className="flex h-7 items-center justify-center border-b border-[#d1d8e2] bg-[#eef1f7] text-[11px] text-slate-500">
					System status
				</div>
				<div className="flex min-h-[58px] items-center gap-5 px-5">
					<NavLink to="/task" className="shrink-0 text-sm font-bold">
						PulseWorks
					</NavLink>
					<div className="flex flex-1 items-center justify-center gap-3">
						<input
							type="search"
							aria-label="Search tasks"
							value={search}
							onChange={(event) => setSearch(event.target.value)}
							placeholder="Search"
							className="h-8 w-full max-w-[240px] rounded border border-slate-400 px-3 text-xs outline-none focus:border-blue-800"
						/>
					</div>
					<div className="flex shrink-0 items-center gap-4">
						<button
							type="button"
							aria-label="Notifications"
							className="h-7 w-7 rounded border border-slate-400 bg-white"
						/>
						<span
							aria-label="User profile"
							className="h-8 w-8 rounded-full bg-slate-400"
						/>
					</div>
				</div>
			</header>

			<div className="grid min-h-[calc(100vh-5.3rem)] grid-cols-1 md:grid-cols-[150px_minmax(0,1fr)_220px]">
				<aside className="border-b border-[#aab5c5] bg-[#eef1f7] p-3 md:border-b-0 md:border-r">
					<nav aria-label="Main navigation" className="flex gap-2 overflow-x-auto md:flex-col">
						<NavLink
							to="/task"
							className={({ isActive }) =>
								`min-w-[100px] rounded border px-3 py-2 text-center text-xs font-semibold ${isActive
									? "border-[#203b60] bg-[#203b60] text-white"
									: "border-slate-400 bg-white text-slate-800"
								}`
							}
						>
							Tasks
						</NavLink>
						{["Analytics", "Settings", "Admin"].map((item) => (
							<span
								key={item}
								className="min-w-[100px] rounded border border-slate-400 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-800"
							>
								{item}
							</span>
						))}
					</nav>
				</aside>

				<main className="min-w-0 p-4 sm:p-5">
					<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
						<h1 className="text-lg font-bold">Tasks</h1>
						<div className="flex items-center gap-2">
							<button
								type="button"
								onClick={() => setShowNewTask((isOpen) => !isOpen)}
								className="rounded-md bg-[#203b60] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2b527f]"
							>
								+ New Task
							</button>
						</div>
					</div>

					{showNewTask && (
						<form
							onSubmit={handleSubmit(addTask)}
							className="mb-4 grid gap-3 rounded-lg border border-slate-300 bg-white p-4 sm:grid-cols-2"
						>
							{submitError && (
								<p role="alert" className="sm:col-span-2 text-sm text-red-600">
									{submitError}
								</p>
							)}
							<div>
								<label className="sr-only" htmlFor="new-task-title">Task title</label>
								<input
									id="new-task-title"
									autoFocus
									aria-invalid={Boolean(errors.title)}
									aria-describedby={errors.title ? "new-task-title-error" : undefined}
									{...register("title")}
									placeholder="Task title"
									className="min-w-0 w-full rounded border border-slate-300 px-3 py-2 text-sm"
								/>
								{errors.title?.message && (
									<p id="new-task-title-error" className="mt-1 text-xs text-red-600">
										{errors.title.message}
									</p>
								)}
							</div>
							<div>
								<label className="sr-only" htmlFor="new-task-owner">Owner</label>
								<input
									id="new-task-owner"
									aria-invalid={Boolean(errors.owner)}
									aria-describedby={errors.owner ? "new-task-owner-error" : undefined}
									{...register("owner")}
									placeholder="Owner"
									className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
								/>
								{errors.owner?.message && (
									<p id="new-task-owner-error" className="mt-1 text-xs text-red-600">
										{errors.owner.message}
									</p>
								)}
							</div>
							<div className="sm:col-span-2">
								<label className="sr-only" htmlFor="new-task-description">Description (optional)</label>
								<textarea
									id="new-task-description"
									{...register("description")}
									placeholder="Description (optional)"
									rows={2}
									className="w-full resize-y rounded border border-slate-300 px-3 py-2 text-sm"
								/>
							</div>
							<div>
								<label className="sr-only" htmlFor="new-task-status">Status</label>
								<select
									id="new-task-status"
									{...register("status")}
									className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
								>
									{filters.slice(1).map((filter) => (
										<option key={filter} value={filter}>{filter}</option>
									))}
								</select>
							</div>
							<div>
								<span className="mb-1 block text-sm font-medium">Image</span>
								<input
									key={imageInputKey}
									id="new-task-image"
									type="file"
									accept="image/*"
									className="sr-only"
									onChange={(event) => setSelectedImage(event.target.files?.[0] ?? null)}
								/>
								<div className="flex flex-wrap items-center gap-2">
									<label
										htmlFor="new-task-image"
										className="cursor-pointer rounded border border-slate-400 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50"
									>
										Choose image
									</label>
									<span aria-live="polite" className="text-xs text-slate-500">
										{selectedImage?.name || "No image selected"}
									</span>
								</div>
								<p className="mt-1 text-xs text-slate-500">Image files up to 5 MB</p>
							</div>
							<button
								type="submit"
								disabled={isSaving}
								className="self-end rounded bg-[#203b60] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2b527f]"
							>
								{isSaving ? "Saving..." : "Add"}
							</button>
						</form>
					)}

					<div className="mb-5 flex flex-wrap gap-2" aria-label="Filter tasks by status">
						{filters.map((filter) => (
							<button
								key={filter}
								type="button"
								aria-pressed={statusFilter === filter}
								onClick={() => setStatusFilter(filter)}
								className={`min-w-[74px] rounded-full border px-4 py-1.5 text-xs ${statusFilter === filter
										? "border-[#9aa9bd] bg-[#dce4ef] text-slate-900"
										: "border-[#aab5c5] bg-white text-slate-700 hover:bg-slate-100"
									}`}
							>
								{filter}
							</button>
						))}
					</div>

					{isLoading ? (
						<p role="status" className="rounded-md border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
							Loading tasks...
						</p>
					) : loadError ? (
						<div role="alert" className="rounded-md border border-red-200 bg-white p-6 text-center text-sm text-red-700">
							<p>Unable to load tasks: {loadError}</p>
							<button
								type="button"
								onClick={() => setReloadCount((count) => count + 1)}
								className="mt-3 rounded bg-[#203b60] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2b527f]"
							>
								Retry
							</button>
						</div>
					) : visibleTasks.length > 0 ? (
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-[850px]:grid-cols-3">
							{visibleTasks.map((task) => (
								<article
									key={task._id}
									className="min-h-[108px] rounded-md border border-[#9aa9bd] bg-white p-3 shadow-sm"
								>
									{task.imageUrl && (
										<img
											src={task.imageUrl}
											alt={task.title}
											className="mb-3 h-32 w-full rounded object-cover"
										/>
									)}
									<h2 className="mb-2 truncate text-xs font-semibold text-slate-800">
										{task.title}
									</h2>
									<div className="mb-3 flex gap-1.5">
										<span className={`rounded-md px-3 py-1 text-[10px] font-medium text-white ${statusStyles[task.status]}`}>
											{task.status}
										</span>
										<span className="rounded-md bg-[#b77b20] px-3 py-1 text-[10px] font-medium text-white">
											{task.owner}
										</span>
									</div>
									{task.description && (
										<p className="line-clamp-2 text-[10px] text-slate-500">
											{task.description}
										</p>
									)}
									<div className="mt-3 border-t border-slate-100 pt-2">
										<div className="flex gap-1">
											<input
												type="text"
												value={taskPrompts[task._id] ?? "Summarize this task"}
												onChange={(e) =>
													setTaskPrompts((prev) => ({ ...prev, [task._id]: e.target.value }))
												}
												placeholder="Ask AI to summarize..."
												className="h-7 flex-1 rounded border border-slate-300 px-2 text-[10px] text-slate-700 focus:outline-none"
											/>
											<button
												type="button"
												onClick={() => handleSummarizeTask(task)}
												disabled={summarizingId !== null}
												className="h-7 rounded bg-[#142D4E] px-2 text-[10px] font-medium text-white disabled:opacity-50"
											>
												{summarizingId === task._id ? "..." : "Ask"}
											</button>
										</div>
										{taskSummaryErrors[task._id] && (
											<p role="alert" className="mt-2 text-[10px] text-red-600">
												{taskSummaryErrors[task._id]}
											</p>
										)}
										{taskSummaries[task._id] && (
											<p role="status" className="mt-2 whitespace-pre-line rounded bg-slate-50 p-2 text-[10px] text-slate-600">
												{taskSummaries[task._id]}
											</p>
										)}
									</div>
								</article>
							))}
						</div>
					) : (
						<p className="rounded-md border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
							{tasks.length === 0 ? "No tasks yet. Add one to get started." : "No tasks match your filters."}
						</p>
					)}
				</main>

				<aside className="hidden border-l border-[#aab5c5] bg-white p-4 md:block">
					<div className="mb-5 flex items-center justify-between gap-2">
						<h2 className="text-xs font-bold">Activity feed</h2>
					</div>
					<ul className="space-y-5">
						{activityItems.map((item, index) => (
							<li key={`${item.initials}-${index}`} className="flex gap-3">
								<span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-400 text-[8px] font-semibold text-white">
									{item.initials}
								</span>
								<div className="min-w-0">
									<p className="text-[10px] leading-4 text-slate-700">
										{item.text}
									</p>
									<p className="text-[9px] text-slate-400">{item.time}</p>
								</div>
							</li>
						))}
					</ul>
				</aside>
			</div>
		</div>
	)
}

export default Tasks