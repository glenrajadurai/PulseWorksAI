import { useEffect, useMemo, useState } from "react"
import { NavLink } from "react-router"
import api from "./api"
import heroImage from "./assets/hero.png"
import "./Workspace.css"

const WorkspaceIcon = ({ className = "" }) => (
	<svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
		<path d="m12 2.8 9 5.1v8.2l-9 5.1-9-5.1V7.9l9-5.1Z" stroke="currentColor" strokeWidth="1.5" />
		<path d="m3.3 8 8.7 5 8.7-5M12 13v7.8" stroke="currentColor" strokeWidth="1.5" />
	</svg>
)

const Workspace = () => {
	const [workspaces, setWorkspaces] = useState([])
	const [search, setSearch] = useState("")
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState("")
	const [reloadCount, setReloadCount] = useState(0)
	const [modal, setModal] = useState(null)
	const [workspaceName, setWorkspaceName] = useState("")
	const [memberEmail, setMemberEmail] = useState("")
	const [formError, setFormError] = useState("")
	const [isSaving, setIsSaving] = useState(false)

	useEffect(() => {
		let isCurrent = true

		const loadWorkspaces = async () => {
			setLoadError("")
			try {
				const { data } = await api.get("/api/workspace")
				if (!Array.isArray(data)) {
					throw new Error("The workspace API returned an invalid response.")
				}
				if (isCurrent) setWorkspaces(data)
			} catch (error) {
				if (isCurrent) {
					setLoadError(error.response?.data?.message || error.message || "Unable to load workspaces.")
				}
			} finally {
				if (isCurrent) setIsLoading(false)
			}
		}

		loadWorkspaces()
		return () => {
			isCurrent = false
		}
	}, [reloadCount])

	const visibleWorkspaces = useMemo(() => {
		const query = search.trim().toLowerCase()
		if (!query) return workspaces
		return workspaces.filter((workspace) => workspace.name.toLowerCase().includes(query))
	}, [search, workspaces])

	const openModal = (dialog) => {
		setFormError("")
		setWorkspaceName("")
		setMemberEmail("")
		setModal(dialog)
	}

	const createWorkspace = async (event) => {
		event.preventDefault()
		setFormError("")
		setIsSaving(true)
		try {
			const { data } = await api.post("/api/workspace/add", { name: workspaceName })
			const createdWorkspace = data.result
			setWorkspaces((current) => [
				{
					id: createdWorkspace._id,
					name: createdWorkspace.name,
					role: "Owner",
					createdAt: createdWorkspace.createdAt,
				},
				...current,
			])
			setModal(null)
		} catch (error) {
			setFormError(error.response?.data?.message || "Failed to create workspace.")
		} finally {
			setIsSaving(false)
		}
	}

	const inviteMember = async (event) => {
		event.preventDefault()
		setFormError("")
		setIsSaving(true)
		try {
			await api.post(`/api/workspace/addUser/${modal.workspace.id}`, { email: memberEmail })
			setModal(null)
		} catch (error) {
			setFormError(error.response?.data?.message || "Failed to add this member.")
		} finally {
			setIsSaving(false)
		}
	}

	return (
		<div className="workspace-app">
			<aside className="workspace-sidebar">
				<NavLink to="/" className="workspace-brand" aria-label="PulseWorks home">
					<span className="brand-mark"><WorkspaceIcon /></span>
					<span>pulseworks<span className="brand-dot">.</span></span>
				</NavLink>

				<div className="sidebar-label">WORKSPACE</div>
				<nav className="workspace-nav" aria-label="Workspace navigation">
					<NavLink to="/" end className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
						<WorkspaceIcon className="nav-icon" />
						<span>All workspaces</span>
					</NavLink>
					<NavLink to="/task" className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
						<svg className="nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
							<path d="M8 5h12M8 12h12M8 19h12M3.5 5h.01M3.5 12h.01M3.5 19h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
						</svg>
						<span>Tasks</span>
					</NavLink>
				</nav>

				<div className="sidebar-bottom">
					<div className="sidebar-tip">
						<span className="tip-spark">✳</span>
						<p>Good work happens together.</p>
						<span>Add your teammates to a workspace to get started.</span>
					</div>
					<div className="sidebar-user">
						<span className="user-avatar">PW</span>
						<span className="user-label">Your account</span>
						<button
							type="button"
							className="logout-button"
							onClick={() => {
								localStorage.removeItem("token")
								window.location.assign("/login")
							}}
						>
							Log out
						</button>
					</div>
				</div>
			</aside>

			<main className="workspace-main">
				<header className="workspace-topbar">
					<div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>Overview</strong></div>
					<div className="topbar-right">
						<span className="topbar-avatar" aria-label="Your profile">PW</span>
					</div>
				</header>

				<div className="workspace-content">
					<section className="workspace-hero">
						<div className="hero-copy">
							<p className="eyebrow"><span className="eyebrow-line" /> YOUR TEAM, IN SYNC</p>
							<h1>Make room for<br /><span>great work.</span></h1>
							<p className="hero-description">Bring your people and projects together. Create a workspace to give every team a place to focus and move forward.</p>
							<button type="button" className="primary-button" onClick={() => openModal({ type: "create" })}>
								<span>+</span> Create workspace
							</button>
						</div>
						<div className="hero-art">
							<div className="art-glow" />
							<img src={heroImage} alt="" />
							<span className="art-caption">A clearer way to work together</span>
						</div>
					</section>

					<section className="workspace-list-section" aria-labelledby="workspace-list-title">
						<div className="section-heading">
							<div>
								<p className="eyebrow section-eyebrow">YOUR TEAM SPACES</p>
								<h2 id="workspace-list-title">Workspaces <span className="count-badge">{workspaces.length}</span></h2>
							</div>
							<div className="workspace-controls">
								<label className="workspace-search">
									<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.6" /><path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
									<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a workspace" aria-label="Find a workspace" />
								</label>
								<button type="button" className="secondary-button" onClick={() => openModal({ type: "create" })}>+ New workspace</button>
							</div>
						</div>

						{isLoading ? (
							<div role="status" className="workspace-state"><span className="loading-dot" /> Loading your workspaces...</div>
						) : loadError ? (
							<div role="alert" className="workspace-state error-state">
								<p>{loadError}</p>
								<button type="button" className="secondary-button" onClick={() => {
									setIsLoading(true)
									setReloadCount((count) => count + 1)
								}}>Try again</button>
							</div>
						) : visibleWorkspaces.length ? (
							<div className="workspace-grid">
								{visibleWorkspaces.map((workspace, index) => (
									<article className="workspace-card" key={workspace.id || workspace._id}>
										<div className={`workspace-card-icon icon-tone-${index % 4}`}><WorkspaceIcon /></div>
										<div className="workspace-card-info">
											<h3>{workspace.name}</h3>
											<p>{workspace.role === "Owner" ? "Owned by you" : "You're a member"}</p>
										</div>
										<span className={`role-tag${workspace.role === "Owner" ? " owner-tag" : ""}`}>{workspace.role}</span>
										<div className="workspace-card-footer">
											<span>{workspace.createdAt ? `Created ${new Date(workspace.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}` : "Workspace"}</span>
											<div className="workspace-card-actions">
												<NavLink to={`/workspace/${workspace.id || workspace._id}/chat`} className="chat-link">
													Open chat <span aria-hidden="true">→</span>
												</NavLink>
												{workspace.role === "Owner" && (
													<button
														type="button"
														className="invite-button"
														onClick={() => openModal({ type: "invite", workspace })}
													>
														Add a member <span aria-hidden="true">↗</span>
													</button>
												)}
											</div>
										</div>
									</article>
								))}
							</div>
						) : (
							<div className="empty-workspaces">
								<div className="empty-icon"><WorkspaceIcon /></div>
								<h3>{search ? "No workspaces found" : "Your first workspace starts here"}</h3>
								<p>{search ? "Try a different search term." : "Create a shared home for your team's projects and tasks."}</p>
								{!search && <button type="button" className="primary-button" onClick={() => openModal({ type: "create" })}>Create your first workspace <span>→</span></button>}
							</div>
						)}
					</section>

					<footer className="workspace-footer">
						<span>© 2026 PulseWorks</span>
						<span>Designed for teams that do more.</span>
					</footer>
				</div>
			</main>

			{modal && (
				<div className="modal-backdrop" onMouseDown={(event) => {
					if (event.target === event.currentTarget && !isSaving) setModal(null)
				}}>
					<section className="workspace-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
						<button type="button" className="modal-close" aria-label="Close dialog" disabled={isSaving} onClick={() => setModal(null)}>×</button>
						<div className="modal-icon"><WorkspaceIcon /></div>
						<p className="eyebrow section-eyebrow">{modal.type === "create" ? "A SPACE FOR YOUR TEAM" : "GROW YOUR TEAM"}</p>
						<h2 id="modal-title">{modal.type === "create" ? "Create a workspace" : "Add a member"}</h2>
						<p className="modal-description">{modal.type === "create" ? "Give your team a shared place to plan, track, and get work done." : `Add an existing PulseWorks account to ${modal.workspace.name}.`}</p>
						<form onSubmit={modal.type === "create" ? createWorkspace : inviteMember}>
							<label htmlFor="workspace-dialog-input">{modal.type === "create" ? "Workspace name" : "Teammate's email"}</label>
							<input
								autoFocus
								id="workspace-dialog-input"
								type={modal.type === "create" ? "text" : "email"}
								value={modal.type === "create" ? workspaceName : memberEmail}
								onChange={(event) => modal.type === "create" ? setWorkspaceName(event.target.value) : setMemberEmail(event.target.value)}
								placeholder={modal.type === "create" ? "e.g. Product team" : "name@company.com"}
								required
								maxLength={modal.type === "create" ? 80 : undefined}
							/>
							{formError && <p role="alert" className="form-error">{formError}</p>}
							<button type="submit" className="primary-button modal-submit" disabled={isSaving}>
								{isSaving ? "Please wait..." : modal.type === "create" ? "Create workspace" : "Add member"}
								{!isSaving && <span>→</span>}
							</button>
						</form>
					</section>
				</div>
			)}
		</div>
	)
}

export default Workspace
