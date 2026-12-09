import { useEffect, useRef, useState } from "react"
import { NavLink, useParams } from "react-router"
import { io } from "socket.io-client"
import api from "./api"
import "./WorkspaceChat.css"

const addMessages = (currentMessages, newMessages) => {
	const messagesById = new Map(currentMessages.map((message) => [message._id, message]))
	newMessages.forEach((message) => messagesById.set(message._id, message))
	return [...messagesById.values()].sort((first, second) =>
		new Date(first.createdAt) - new Date(second.createdAt)
	)
}

const WorkspaceChat = () => {
	const { workspaceId } = useParams()
	const [messages, setMessages] = useState([])
	const [draft, setDraft] = useState("")
	const [isLoading, setIsLoading] = useState(true)
	const [isConnected, setIsConnected] = useState(false)
	const [isJoined, setIsJoined] = useState(false)
	const [loadError, setLoadError] = useState("")
	const [connectionError, setConnectionError] = useState("")
	const [sendError, setSendError] = useState("")
	const [isSending, setIsSending] = useState(false)
	const socketRef = useRef(null)
	const messagesEndRef = useRef(null)

	useEffect(() => {
		let isCurrent = true
		const socket = io("http://localhost:3000", {
			autoConnect: false,
			auth: { token: localStorage.getItem("token") },
		})
		socketRef.current = socket

		const handleMessage = (message) => {
			if (isCurrent && String(message.workspaceId) === workspaceId) {
				setMessages((current) => addMessages(current, [message]))
			}
		}

		socket.on("workspace_message", handleMessage)
		socket.on("connect", () => {
			if (isCurrent) {
				setIsConnected(true)
				setConnectionError("")
			}
			socket.emit("join_workspace", { workspaceId }, (result) => {
				if (!isCurrent) return
				if (result?.error) {
					setConnectionError(result.error)
					setIsJoined(false)
					return
				}
				setIsJoined(true)
			})
		})
		socket.on("disconnect", () => {
			if (isCurrent) {
				setIsConnected(false)
				setIsJoined(false)
			}
		})
		socket.on("connect_error", (error) => {
			if (isCurrent) setConnectionError(error.message || "Unable to connect to chat.")
		})
		socket.connect()

		api.get(`/api/workspace/${workspaceId}/messages`)
			.then(({ data }) => {
				if (!Array.isArray(data.messages)) {
					throw new Error("The chat API returned an invalid response.")
				}
				if (isCurrent) setMessages((current) => addMessages(current, data.messages))
			})
			.catch((error) => {
				if (isCurrent) {
					setLoadError(error.response?.data?.message || error.message || "Unable to load messages.")
				}
			})
			.finally(() => {
				if (isCurrent) setIsLoading(false)
			})

		return () => {
			isCurrent = false
			socket.emit("leave_workspace", { workspaceId })
			socket.disconnect()
			socketRef.current = null
		}
	}, [workspaceId])

	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
	}, [messages])

	const sendMessage = (event) => {
		event.preventDefault()
		const message = draft.trim()
		if (!message || isSending) return
		if (!socketRef.current?.connected || !isJoined) {
			setSendError("Connect to the workspace chat before sending a message.")
			return
		}

		setSendError("")
		setIsSending(true)
		socketRef.current.emit("send_workspace_message", { workspaceId, message }, (result) => {
			setIsSending(false)
			if (result?.error) {
				setSendError(result.error)
				return
			}
			setDraft("")
		})
	}

	return (
		<main className="workspace-chat-page">
			<header className="workspace-chat-header">
				<NavLink to="/" className="workspace-chat-back">← Workspaces</NavLink>
				<div>
					<p className="chat-eyebrow">TEAM CONVERSATION</p>
					<h1>Workspace chat</h1>
				</div>
				<p className={`chat-connection${isConnected && isJoined ? " connected" : ""}`}>
					<span /> {isConnected && isJoined ? "Connected" : isConnected ? "Joining..." : "Connecting..."}
				</p>
			</header>

			<section className="workspace-chat-panel" aria-label="Workspace chat messages">
				<div className="workspace-chat-messages" aria-live="polite">
					{isLoading ? (
						<p className="chat-empty">Loading messages...</p>
					) : loadError ? (
						<p role="alert" className="chat-error">{loadError}</p>
					) : messages.length === 0 ? (
						<div className="chat-empty">
							<strong>Start the conversation</strong>
							<span>Messages sent here are shared with workspace members.</span>
						</div>
					) : messages.map((message) => (
						<article className="workspace-chat-message" key={message._id}>
							<span className="chat-message-avatar">
								{(message.senderId?.name || "M").slice(0, 1).toUpperCase()}
							</span>
							<div className="chat-message-body">
								<div className="chat-message-meta">
									<strong>{message.senderId?.name || "Workspace member"}</strong>
									<time dateTime={message.createdAt}>
										{new Date(message.createdAt).toLocaleString()}
									</time>
								</div>
								<p>{message.message}</p>
							</div>
						</article>
					))}
					<div ref={messagesEndRef} />
				</div>

				{connectionError && <p role="alert" className="chat-error chat-connection-error">{connectionError}</p>}
				<form className="workspace-chat-form" onSubmit={sendMessage}>
					<label className="sr-only" htmlFor="workspace-chat-message">Write a message</label>
					<textarea
						id="workspace-chat-message"
						value={draft}
						onChange={(event) => setDraft(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Enter" && !event.shiftKey) {
								event.preventDefault()
								event.currentTarget.form.requestSubmit()
							}
						}}
						placeholder="Write a message..."
						maxLength={2000}
						rows={2}
						disabled={!isConnected || !isJoined || isSending}
					/>
					<button type="submit" disabled={!draft.trim() || !isConnected || !isJoined || isSending}>
						{isSending ? "Sending..." : "Send"}
					</button>
					{sendError && <p role="alert" className="chat-error">{sendError}</p>}
				</form>
			</section>
		</main>
	)
}

export default WorkspaceChat
