import {
  createContext,
  useContext,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import QRCode from "react-qr-code";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, fileToBase64 } from "./api";
import type { Portfolio } from "./types";

type Project = Portfolio["projects"][number];

const TABS = [
  "Inbox",
  "Remarks",
  "Projects",
  "Skills",
  "Experience",
  "Certifications",
  "Media",
  "Profile & CV",
  "Security",
] as const;
type Tab = (typeof TABS)[number];

const ANIMATIONS = [
  "traffic",
  "agent",
  "loop",
  "shield",
  "chain",
  "future",
  "generic",
];

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["portfolio"] });
    qc.invalidateQueries({ queryKey: ["admin-media"] });
    qc.invalidateQueries({ queryKey: ["admin-messages"] });
    qc.invalidateQueries({ queryKey: ["admin-remarks"] });
  };
}

/** Placeholder only — the real session is an httpOnly cookie set by the server. */
const SessionContext = createContext("");
function useToken() {
  return useContext(SessionContext);
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

/* ---------------- Inbox ---------------- */
function Inbox() {
  const token = useToken();
  const invalidate = useInvalidate();
  const query = useQuery({
    queryKey: ["admin-messages"],
    queryFn: () => api.listMessages({ sessionToken: token }),
  });
  const [notice, setNotice] = useState("");
  const setRead = useMutation({
    mutationFn: (args: { id: number; isRead: boolean }) =>
      api.setMessageRead({ ...args, sessionToken: token }),
    onSuccess: invalidate,
    onError: (e) =>
      setNotice(
        e instanceof Error ? e.message : "Could not update the message.",
      ),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteMessage({ sessionToken: token, id }),
    onSuccess: () => {
      setNotice("Message deleted.");
      invalidate();
    },
    onError: (e) =>
      setNotice(
        e instanceof Error ? e.message : "Could not delete the message.",
      ),
  });
  if (query.isPending) return <p className="pf-dim">Loading inbox…</p>;
  if (query.error)
    return (
      <p role="alert">
        Could not load the inbox.{" "}
        <button
          type="button"
          className="pf-btn"
          onClick={() => query.refetch()}
        >
          Retry
        </button>
      </p>
    );
  const messages = query.data.messages;
  return (
    <div className="grid gap-4">
      {notice ? (
        <p role="status" className="text-sm pf-dim">
          {notice}
        </p>
      ) : null}
      {messages.length === 0 ? (
        <div className="pf-card p-6">
          <p className="pf-display text-xl font-bold">No messages yet.</p>
          <p className="pf-dim mt-1">
            When someone uses the contact form, their message will appear here.
          </p>
        </div>
      ) : (
        messages.map((m) => (
          <article
            key={m.id}
            className="pf-card p-5"
            style={{ opacity: m.isRead ? 0.75 : 1 }}
          >
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="pf-display text-lg font-bold">{m.name}</h3>
              <a
                href={`mailto:${m.email}`}
                className="pf-mono text-sm pf-accent underline underline-offset-4"
              >
                {m.email}
              </a>
              <span className="pf-mono text-xs pf-dim ml-auto">
                {new Date(m.createdAt).toLocaleString()}{" "}
                {m.isRead ? "· read" : "· NEW"}
              </span>
            </div>
            {m.subject ? (
              <p className="font-semibold mt-2">{m.subject}</p>
            ) : null}
            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[15px]">
              {m.message}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="pf-btn"
                onClick={() => setRead.mutate({ id: m.id, isRead: !m.isRead })}
              >
                {m.isRead ? "Mark unread" : "Mark read"}
              </button>
              <a
                className="pf-btn"
                href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "your message"}`)}`}
              >
                Reply by email
              </a>
              <button
                type="button"
                className="pf-btn"
                aria-label={`Delete message from ${m.name}`}
                onClick={() => remove.mutate(m.id)}
              >
                Delete
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}

/* ---------------- Projects ---------------- */
function ProjectForm({
  project,
  mediaItems,
  onDone,
}: {
  project: Project | null;
  mediaItems: Array<{ blobKey: string; name: string }>;
  onDone: () => void;
}) {
  const token = useToken();
  const invalidate = useInvalidate();
  const [form, setForm] = useState({
    title: project?.title ?? "",
    subtitle: project?.subtitle ?? "",
    description: project?.description ?? "",
    category: project?.category ?? "",
    tags: project?.tags ?? "",
    link: project?.link ?? "",
    featured: project?.featured ?? false,
    slot: project?.slot ?? 99,
    sort: project?.sort ?? 50,
    animation: project?.animation ?? "generic",
    imageBlobKey: project?.imageBlobKey ?? "",
  });
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: () =>
      api.saveProject({
        sessionToken: token,
        id: project?.id ?? null,
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        tags: form.tags.trim(),
        link: form.link.trim(),
        featured: form.featured,
        slot: Number(form.slot) || 99,
        sort: Number(form.sort) || 50,
        animation: form.animation,
        imageBlobKey: form.imageBlobKey || null,
      }),
    onSuccess: () => {
      invalidate();
      onDone();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not save the project."),
  });
  const set =
    (key: keyof typeof form) =>
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setNotice("Give the project a title first.");
      return;
    }
    save.mutate();
  };
  return (
    <form onSubmit={submit} className="pf-card p-5 grid gap-4">
      <h3 className="pf-display text-xl font-bold">
        {project ? `Edit: ${project.title}` : "New project"}
      </h3>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Title">
          <input
            aria-label="Project title"
            className="pf-input"
            value={form.title}
            onChange={set("title")}
          />
        </Field>
        <Field label="Subtitle">
          <input
            aria-label="Project subtitle"
            className="pf-input"
            value={form.subtitle}
            onChange={set("subtitle")}
          />
        </Field>
        <Field label="Category">
          <input
            aria-label="Project category"
            className="pf-input"
            value={form.category}
            onChange={set("category")}
            placeholder="Full-Stack / Agentic AI / Blockchain / Reserved"
          />
        </Field>
        <Field label="Tags (comma separated)">
          <input
            aria-label="Project tags"
            className="pf-input"
            value={form.tags}
            onChange={set("tags")}
          />
        </Field>
        <Field label="Link (optional)">
          <input
            aria-label="Project link"
            className="pf-input"
            value={form.link}
            onChange={set("link")}
            placeholder="https://github.com/…"
          />
        </Field>
        <Field label="2D animation">
          <select
            aria-label="Project animation"
            className="pf-input"
            value={form.animation}
            onChange={set("animation")}
          >
            {ANIMATIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Image from media library (optional)">
          <select
            aria-label="Project image"
            className="pf-input"
            value={form.imageBlobKey}
            onChange={set("imageBlobKey")}
          >
            <option value="">No image — use the animation</option>
            {mediaItems.map((m) => (
              <option key={m.blobKey} value={m.blobKey}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Featured slot">
            <input
              aria-label="Featured slot"
              type="number"
              className="pf-input"
              value={form.slot}
              onChange={set("slot")}
            />
          </Field>
          <Field label="Sort order">
            <input
              aria-label="Sort order"
              type="number"
              className="pf-input"
              value={form.sort}
              onChange={set("sort")}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm font-medium pt-6">
            <input
              aria-label="Featured project"
              type="checkbox"
              className="w-5 h-5"
              checked={form.featured}
              onChange={(e) =>
                setForm((f) => ({ ...f, featured: e.target.checked }))
              }
            />
            Featured
          </label>
        </div>
      </div>
      <Field label="Description">
        <textarea
          aria-label="Project description"
          className="pf-input"
          rows={4}
          value={form.description}
          onChange={set("description")}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="pf-btn pf-btn-solid"
          disabled={save.isPending}
        >
          {save.isPending ? "Saving…" : "Save project"}
        </button>
        <button type="button" className="pf-btn" onClick={onDone}>
          Cancel
        </button>
        {notice ? (
          <p role="status" className="text-sm pf-dim">
            {notice}
          </p>
        ) : null}
      </div>
    </form>
  );
}

function ProjectsAdmin({ data }: { data: Portfolio }) {
  const token = useToken();
  const invalidate = useInvalidate();
  const media = useQuery({
    queryKey: ["admin-media"],
    queryFn: () => api.listMedia({ sessionToken: token }),
  });
  const [editing, setEditing] = useState<Project | null | "new">(null);
  const [notice, setNotice] = useState("");
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteProject({ sessionToken: token, id }),
    onSuccess: () => {
      setNotice("Project deleted.");
      invalidate();
    },
    onError: (e) =>
      setNotice(
        e instanceof Error ? e.message : "Could not delete the project.",
      ),
  });
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="pf-dim text-sm">
          Featured projects fill the six slots (by slot number). Everything else
          goes to More Builds.
        </p>
        <button
          type="button"
          className="pf-btn pf-btn-solid ml-auto"
          onClick={() => setEditing("new")}
        >
          Add project
        </button>
      </div>
      {notice ? (
        <p role="status" className="text-sm pf-dim">
          {notice}
        </p>
      ) : null}
      {editing !== null ? (
        <ProjectForm
          key={editing === "new" ? "new" : editing.id}
          project={editing === "new" ? null : editing}
          mediaItems={media.data?.items ?? []}
          onDone={() => setEditing(null)}
        />
      ) : null}
      {data.projects.map((project) => (
        <article
          key={project.id}
          className="pf-card p-4 flex flex-wrap items-center gap-3"
        >
          <div className="min-w-0 grow">
            <h3 className="pf-display font-bold truncate">
              {project.title}{" "}
              <span className="pf-dim font-normal">— {project.subtitle}</span>
            </h3>
            <p className="pf-mono text-xs pf-dim">
              {project.featured
                ? `Featured slot ${project.slot}`
                : "More Builds"}{" "}
              · {project.category} · animation: {project.animation}
            </p>
          </div>
          <button
            type="button"
            className="pf-btn"
            aria-label={`Edit ${project.title}`}
            onClick={() => setEditing(project)}
          >
            Edit
          </button>
          <button
            type="button"
            className="pf-btn"
            aria-label={`Delete ${project.title}`}
            onClick={() => remove.mutate(project.id)}
          >
            Delete
          </button>
        </article>
      ))}
    </div>
  );
}

/* ---------------- Skills ---------------- */
function SkillsAdmin({ data }: { data: Portfolio }) {
  const token = useToken();
  const invalidate = useInvalidate();
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const add = useMutation({
    mutationFn: () =>
      api.saveSkill({
        sessionToken: token,
        id: null,
        category: category.trim(),
        name: name.trim(),
        sort: 50,
      }),
    onSuccess: () => {
      setName("");
      setNotice("Skill added.");
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not add the skill."),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteSkill({ sessionToken: token, id }),
    onSuccess: invalidate,
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not delete the skill."),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!category.trim() || !name.trim()) {
      setNotice("Enter both a category and a skill name.");
      return;
    }
    add.mutate();
  };
  return (
    <div className="grid gap-5">
      <form
        onSubmit={submit}
        className="pf-card p-5 grid sm:grid-cols-[1fr_1fr_auto] gap-4 items-end"
      >
        <Field label="Category">
          <input
            aria-label="Skill category"
            className="pf-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Programming / AI / Blockchain…"
          />
        </Field>
        <Field label="Skill">
          <input
            aria-label="Skill name"
            className="pf-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. TypeScript"
          />
        </Field>
        <button
          type="submit"
          className="pf-btn pf-btn-solid"
          disabled={add.isPending}
        >
          Add skill
        </button>
      </form>
      {notice ? (
        <p role="status" className="text-sm pf-dim">
          {notice}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {data.skills.map((s) => (
          <span
            key={s.id}
            className="pf-chip"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: ".45rem",
              padding: ".35rem .4rem .35rem .75rem",
            }}
          >
            {s.category}: {s.name}
            <button
              type="button"
              aria-label={`Delete skill ${s.name}`}
              onClick={() => remove.mutate(s.id)}
              style={{
                border: "none",
                background: "transparent",
                cursor: "pointer",
                color: "inherit",
                minHeight: "1.6rem",
                minWidth: "1.6rem",
              }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Experience & Certifications ---------------- */
function ExperienceAdmin({ data }: { data: Portfolio }) {
  const token = useToken();
  const invalidate = useInvalidate();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    title: "",
    org: "",
    period: "",
    bullets: "",
  });
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: () =>
      api.saveExperience({
        sessionToken: token,
        id: editingId,
        ...form,
        sort: 50,
      }),
    onSuccess: () => {
      setForm({ title: "", org: "", period: "", bullets: "" });
      setEditingId(null);
      setNotice("Experience saved.");
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not save."),
  });
  const remove = useMutation({
    mutationFn: (id: number) =>
      api.deleteExperience({ sessionToken: token, id }),
    onSuccess: invalidate,
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not delete."),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setNotice("Give the entry a title.");
      return;
    }
    save.mutate();
  };
  return (
    <div className="grid gap-4">
      <form onSubmit={submit} className="pf-card p-5 grid gap-4">
        <h3 className="pf-display text-xl font-bold">
          {editingId ? "Edit experience" : "Add experience"}
        </h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Title">
            <input
              aria-label="Experience title"
              className="pf-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <Field label="Organisation (optional)">
            <input
              aria-label="Experience organisation"
              className="pf-input"
              value={form.org}
              onChange={(e) => setForm({ ...form, org: e.target.value })}
            />
          </Field>
          <Field label="Period">
            <input
              aria-label="Experience period"
              className="pf-input"
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              placeholder="October 2026 — Present"
            />
          </Field>
        </div>
        <Field label="Bullet points (one per line)">
          <textarea
            aria-label="Experience bullet points"
            className="pf-input"
            rows={5}
            value={form.bullets}
            onChange={(e) => setForm({ ...form, bullets: e.target.value })}
          />
        </Field>
        <div className="flex flex-wrap gap-3 items-center">
          <button
            type="submit"
            className="pf-btn pf-btn-solid"
            disabled={save.isPending}
          >
            Save experience
          </button>
          {editingId ? (
            <button
              type="button"
              className="pf-btn"
              onClick={() => {
                setEditingId(null);
                setForm({ title: "", org: "", period: "", bullets: "" });
              }}
            >
              Cancel edit
            </button>
          ) : null}
          {notice ? (
            <p role="status" className="text-sm pf-dim">
              {notice}
            </p>
          ) : null}
        </div>
      </form>
      {data.experience.map((e) => (
        <article
          key={e.id}
          className="pf-card p-4 flex flex-wrap items-center gap-3"
        >
          <div className="grow min-w-0">
            <h3 className="pf-display font-bold truncate">{e.title}</h3>
            <p className="pf-mono text-xs pf-dim">{e.period}</p>
          </div>
          <button
            type="button"
            className="pf-btn"
            aria-label={`Edit ${e.title}`}
            onClick={() => {
              setEditingId(e.id);
              setForm({
                title: e.title,
                org: e.org,
                period: e.period,
                bullets: e.bullets,
              });
            }}
          >
            Edit
          </button>
          <button
            type="button"
            className="pf-btn"
            aria-label={`Delete ${e.title}`}
            onClick={() => remove.mutate(e.id)}
          >
            Delete
          </button>
        </article>
      ))}
    </div>
  );
}

function CertificationsAdmin({ data }: { data: Portfolio }) {
  const token = useToken();
  const invalidate = useInvalidate();
  const [editingId, setEditingId] = useState<number | null>(null);
  const emptyCert = {
    title: "",
    issuer: "",
    dateLabel: "",
    link: "",
    description: "",
    detail: "",
    fileAsset: "",
    fileName: "",
    fileBlobKey: null as string | null,
    previewBlobKey: null as string | null,
  };
  const [form, setForm] = useState(emptyCert);
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: () =>
      api.saveCertification({
        sessionToken: token,
        id: editingId,
        ...form,
        sort: 50,
      }),
    onSuccess: () => {
      setForm(emptyCert);
      setEditingId(null);
      setNotice("Certification saved. It now appears on the public page.");
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not save."),
  });
  const uploadFile = useMutation({
    mutationFn: async (args: {
      id: number;
      kind: "file" | "preview";
      file: File;
    }) => {
      const { dataBase64, mimeType } = await fileToBase64(args.file);
      return api.uploadCertificationFile({
        sessionToken: token,
        id: args.id,
        kind: args.kind,
        name: args.file.name,
        mimeType:
          mimeType || (args.kind === "file" ? "application/pdf" : "image/jpeg"),
        dataBase64,
      });
    },
    onSuccess: () => {
      setNotice("Certificate file updated. Visitors now get the new file.");
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Upload failed."),
  });
  const remove = useMutation({
    mutationFn: (id: number) =>
      api.deleteCertification({ sessionToken: token, id }),
    onSuccess: invalidate,
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not delete."),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setNotice("Give the certification a title.");
      return;
    }
    save.mutate();
  };
  return (
    <div className="grid gap-4">
      <p className="pf-dim text-sm">
        Only add certifications you actually hold — they appear publicly under
        Education.
      </p>
      <form onSubmit={submit} className="pf-card p-5 grid gap-4">
        <h3 className="pf-display text-xl font-bold">
          {editingId ? "Edit certification" : "Add certification"}
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Title">
            <input
              aria-label="Certification title"
              className="pf-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <Field label="Issuer">
            <input
              aria-label="Certification issuer"
              className="pf-input"
              value={form.issuer}
              onChange={(e) => setForm({ ...form, issuer: e.target.value })}
            />
          </Field>
          <Field label="Date">
            <input
              aria-label="Certification date"
              className="pf-input"
              value={form.dateLabel}
              onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
              placeholder="December 2026"
            />
          </Field>
          <Field label="Verification link (optional)">
            <input
              aria-label="Certification link"
              className="pf-input"
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            aria-label="Certification description"
            className="pf-input"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <Field label="Course / detail list (one per line, optional)">
          <textarea
            aria-label="Certification detail list"
            className="pf-input"
            rows={4}
            value={form.detail}
            onChange={(e) => setForm({ ...form, detail: e.target.value })}
          />
        </Field>
        <div className="flex flex-wrap gap-3 items-center">
          <button
            type="submit"
            className="pf-btn pf-btn-solid"
            disabled={save.isPending}
          >
            Save certification
          </button>
          {notice ? (
            <p role="status" className="text-sm pf-dim">
              {notice}
            </p>
          ) : null}
        </div>
      </form>
      {data.certifications.length === 0 ? (
        <p className="pf-dim">No certifications listed yet.</p>
      ) : null}
      {data.certifications.map((c) => (
        <article
          key={c.id}
          className="pf-card p-4 flex flex-wrap items-center gap-3"
        >
          <div className="grow min-w-0">
            <h3 className="pf-display font-bold truncate">{c.title}</h3>
            <p className="pf-mono text-xs pf-dim">
              {[c.issuer, c.dateLabel].filter(Boolean).join(" · ")}
            </p>
          </div>
          <button
            type="button"
            className="pf-btn"
            aria-label={`Edit ${c.title}`}
            onClick={() => {
              setEditingId(c.id);
              setForm({
                title: c.title,
                issuer: c.issuer,
                dateLabel: c.dateLabel,
                link: c.link,
                description: c.description,
                detail: c.detail,
                fileAsset: c.fileAsset,
                fileName: c.fileName,
                fileBlobKey: c.fileBlobKey,
                previewBlobKey: c.previewBlobKey,
              });
            }}
          >
            Edit
          </button>
          <label className="pf-btn" style={{ cursor: "pointer" }}>
            Replace PDF
            <input
              aria-label={`Replace PDF for ${c.title}`}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadFile.mutate({ id: c.id, kind: "file", file });
                e.target.value = "";
              }}
            />
          </label>
          <label className="pf-btn" style={{ cursor: "pointer" }}>
            Replace preview
            <input
              aria-label={`Replace preview image for ${c.title}`}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file)
                  uploadFile.mutate({ id: c.id, kind: "preview", file });
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            className="pf-btn"
            aria-label={`Delete ${c.title}`}
            onClick={() => remove.mutate(c.id)}
          >
            Delete
          </button>
        </article>
      ))}
    </div>
  );
}

/* ---------------- Media ---------------- */
function MediaAdmin() {
  const token = useToken();
  const invalidate = useInvalidate();
  const query = useQuery({
    queryKey: ["admin-media"],
    queryFn: () => api.listMedia({ sessionToken: token }),
  });
  const [notice, setNotice] = useState("");
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.uploadMedia({
        sessionToken: token,
        name: file.name,
        mimeType,
        dataBase64,
      });
    },
    onSuccess: () => {
      setNotice("Image uploaded. You can now attach it to a project.");
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Upload failed."),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteMedia({ sessionToken: token, id }),
    onSuccess: invalidate,
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not delete the image."),
  });
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload.mutate(file);
    e.target.value = "";
  };
  return (
    <div className="grid gap-5">
      <div className="pf-card p-5 grid gap-3">
        <h3 className="pf-display text-xl font-bold">Upload an image</h3>
        <p className="pf-dim text-sm">
          Project screenshots or photos. Attach an image to a project from the
          Projects tab.
        </p>
        <label
          className="pf-btn pf-btn-solid"
          style={{ justifySelf: "start", cursor: "pointer" }}
        >
          {upload.isPending ? "Uploading…" : "Choose image"}
          <input
            aria-label="Upload image"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFile}
          />
        </label>
        {notice ? (
          <p role="status" className="text-sm pf-dim">
            {notice}
          </p>
        ) : null}
      </div>
      {query.isPending ? <p className="pf-dim">Loading media…</p> : null}
      {query.data && query.data.items.length === 0 ? (
        <p className="pf-dim">
          No images yet. Projects use their 2D animations until you add one.
        </p>
      ) : null}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {(query.data?.items ?? []).map((m) => (
          <figure key={m.id} className="pf-card overflow-hidden">
            {m.url ? (
              <img
                src={m.url}
                alt={m.name}
                className="h-32 w-full object-cover"
              />
            ) : null}
            <figcaption className="p-3 grid gap-2">
              <span className="text-sm truncate">{m.name}</span>
              <button
                type="button"
                className="pf-btn"
                aria-label={`Delete image ${m.name}`}
                onClick={() => remove.mutate(m.id)}
              >
                Delete
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Profile & CV ---------------- */
function ProfileAdmin({ data }: { data: Portfolio }) {
  const token = useToken();
  const invalidate = useInvalidate();
  const p = data.profile;
  const [form, setForm] = useState({
    name: p["name"] ?? "",
    title: p["title"] ?? "",
    email: p["email"] ?? "",
    github: p["github"] ?? "",
    about: p["about"] ?? "",
    educationTitle: p["educationTitle"] ?? "",
    educationNote: p["educationNote"] ?? "",
    qualities: p["qualities"] ?? "",
  });
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: () => api.saveProfile({ ...form, sessionToken: token }),
    onSuccess: () => {
      setNotice("Profile saved. The portfolio now shows the updated content.");
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not save the profile."),
  });
  const uploadCv = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.uploadCv({
        sessionToken: token,
        name: file.name,
        mimeType: mimeType || "application/pdf",
        dataBase64,
      });
    },
    onSuccess: () => {
      setNotice("CV uploaded. The Download CV button now serves this file.");
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "CV upload failed."),
  });
  const removeCv = useMutation({
    mutationFn: () => api.removeCv({ sessionToken: token }),
    onSuccess: () => {
      setNotice(
        "Uploaded CV removed. The button now generates a CV from your portfolio content.",
      );
      invalidate();
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not remove the CV."),
  });
  const set =
    (key: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };
  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="pf-card p-5 grid gap-4">
        <h3 className="pf-display text-xl font-bold">Profile</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name">
            <input
              aria-label="Profile name"
              className="pf-input"
              value={form.name}
              onChange={set("name")}
            />
          </Field>
          <Field label="Title">
            <input
              aria-label="Profile title"
              className="pf-input"
              value={form.title}
              onChange={set("title")}
            />
          </Field>
          <Field label="Public email">
            <input
              aria-label="Profile email"
              type="email"
              className="pf-input"
              value={form.email}
              onChange={set("email")}
            />
          </Field>
          <Field label="GitHub URL">
            <input
              aria-label="Profile GitHub URL"
              className="pf-input"
              value={form.github}
              onChange={set("github")}
            />
          </Field>
          <Field label="Education">
            <input
              aria-label="Education title"
              className="pf-input"
              value={form.educationTitle}
              onChange={set("educationTitle")}
            />
          </Field>
          <Field label="Education note">
            <input
              aria-label="Education note"
              className="pf-input"
              value={form.educationNote}
              onChange={set("educationNote")}
            />
          </Field>
        </div>
        <Field label="About">
          <textarea
            aria-label="About text"
            className="pf-input"
            rows={4}
            value={form.about}
            onChange={set("about")}
          />
        </Field>
        <Field label="Personal qualities (comma separated)">
          <textarea
            aria-label="Personal qualities"
            className="pf-input"
            rows={2}
            value={form.qualities}
            onChange={set("qualities")}
          />
        </Field>
        <div>
          <button
            type="submit"
            className="pf-btn pf-btn-solid"
            disabled={save.isPending}
          >
            {save.isPending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>

      <div className="pf-card p-5 grid gap-3">
        <h3 className="pf-display text-xl font-bold">CV file</h3>
        <p className="pf-dim text-sm">
          {data.cv
            ? `Current CV: ${data.cv.name}. The Download CV button serves this file.`
            : "No CV uploaded yet — the Download CV button generates one from your portfolio content. Upload a PDF to replace it."}
        </p>
        <div className="flex flex-wrap gap-3">
          <label className="pf-btn pf-btn-solid" style={{ cursor: "pointer" }}>
            {uploadCv.isPending
              ? "Uploading…"
              : data.cv
                ? "Replace CV (PDF)"
                : "Upload CV (PDF)"}
            <input
              aria-label="Upload CV PDF"
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadCv.mutate(file);
                e.target.value = "";
              }}
            />
          </label>
          {data.cv ? (
            <>
              <a className="pf-btn" href={data.cv.url} download={data.cv.name}>
                Download current CV
              </a>
              <button
                type="button"
                className="pf-btn"
                onClick={() => removeCv.mutate()}
              >
                Remove CV
              </button>
            </>
          ) : null}
        </div>
        {notice ? (
          <p role="status" className="text-sm pf-dim">
            {notice}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Remarks moderation ---------------- */
function RemarksAdmin() {
  const token = useToken();
  const invalidate = useInvalidate();
  const query = useQuery({
    queryKey: ["admin-remarks"],
    queryFn: () => api.listRemarks({ sessionToken: token }),
  });
  const [notice, setNotice] = useState("");
  const setStatus = useMutation({
    mutationFn: (args: {
      id: number;
      status: "pending" | "approved" | "rejected";
    }) => api.setRemarkStatus({ sessionToken: token, ...args }),
    onSuccess: () => {
      setNotice("Remark updated.");
      invalidate();
    },
    onError: (e) =>
      setNotice(
        e instanceof Error ? e.message : "Could not update the remark.",
      ),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteRemark({ sessionToken: token, id }),
    onSuccess: () => {
      setNotice("Remark deleted.");
      invalidate();
    },
    onError: (e) =>
      setNotice(
        e instanceof Error ? e.message : "Could not delete the remark.",
      ),
  });
  if (query.isPending) return <p className="pf-dim">Loading remarks…</p>;
  if (query.error)
    return (
      <p role="alert">
        Could not load remarks.{" "}
        <button
          type="button"
          className="pf-btn"
          onClick={() => query.refetch()}
        >
          Retry
        </button>
      </p>
    );
  const remarks = query.data.remarks;
  const pending = remarks.filter((r) => r.status === "pending");
  const decided = remarks.filter((r) => r.status !== "pending");
  const card = (r: (typeof remarks)[number]) => (
    <article
      key={r.id}
      className="pf-card p-5"
      style={{ opacity: r.status === "rejected" ? 0.65 : 1 }}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="pf-display text-lg font-bold">{r.name}</h3>
        {r.role ? <span className="pf-dim text-sm">{r.role}</span> : null}
        {r.rating > 0 ? (
          <span className="pf-accent" aria-label={`${r.rating} out of 5 stars`}>
            {"★".repeat(r.rating)}
            <span className="pf-dim">{"★".repeat(5 - r.rating)}</span>
          </span>
        ) : null}
        <span className="pf-mono text-xs pf-dim ml-auto">
          {new Date(r.createdAt).toLocaleString()} · {r.status.toUpperCase()}
        </span>
      </div>
      <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[15px]">
        “{r.remark}”
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {r.status !== "approved" ? (
          <button
            type="button"
            className="pf-btn pf-btn-solid"
            aria-label={`Approve remark from ${r.name}`}
            onClick={() => setStatus.mutate({ id: r.id, status: "approved" })}
          >
            Approve — show on site
          </button>
        ) : null}
        {r.status !== "rejected" ? (
          <button
            type="button"
            className="pf-btn"
            aria-label={`Reject remark from ${r.name}`}
            onClick={() => setStatus.mutate({ id: r.id, status: "rejected" })}
          >
            Reject
          </button>
        ) : null}
        {r.status !== "pending" ? (
          <button
            type="button"
            className="pf-btn"
            aria-label={`Move remark from ${r.name} back to pending`}
            onClick={() => setStatus.mutate({ id: r.id, status: "pending" })}
          >
            Back to pending
          </button>
        ) : null}
        <button
          type="button"
          className="pf-btn"
          aria-label={`Delete remark from ${r.name}`}
          onClick={() => remove.mutate(r.id)}
        >
          Delete
        </button>
      </div>
    </article>
  );
  return (
    <div className="grid gap-4">
      <p className="pf-dim text-sm">
        Visitor remarks stay hidden until you approve them. Approved remarks
        appear in the Remarks section of the site.
      </p>
      {notice ? (
        <p role="status" className="text-sm pf-dim">
          {notice}
        </p>
      ) : null}
      {remarks.length === 0 ? (
        <div className="pf-card p-6">
          <p className="pf-display text-xl font-bold">No remarks yet.</p>
          <p className="pf-dim mt-1">
            When a visitor leaves a remark, it will wait here for your approval.
          </p>
        </div>
      ) : null}
      {pending.length > 0 ? (
        <h3 className="pf-display text-xl font-bold mt-2">
          Waiting for approval ({pending.length})
        </h3>
      ) : null}
      {pending.map(card)}
      {decided.length > 0 ? (
        <h3 className="pf-display text-xl font-bold mt-4">Already decided</h3>
      ) : null}
      {decided.map(card)}
    </div>
  );
}

/* ---------------- Security ---------------- */
function SecurityAdmin({
  onSessionTokenChange,
}: {
  onSessionTokenChange: (token: string) => void;
}) {
  const token = useToken();
  const [notice, setNotice] = useState("");
  const fail = (e: unknown) =>
    setNotice(e instanceof Error ? e.message : "Something went wrong.");

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    code: "",
    newPassword: "",
    confirm: "",
  });
  const changePassword = useMutation({
    mutationFn: () =>
      api.changeOwnerPassword({
        sessionToken: token,
        currentPassword: pwForm.currentPassword,
        code: pwForm.code.trim(),
        newPassword: pwForm.newPassword,
      }),
    onSuccess: (r) => {
      onSessionTokenChange(r.sessionToken);
      setPwForm({
        currentPassword: "",
        code: "",
        newPassword: "",
        confirm: "",
      });
      setNotice("Password changed. Other sessions were signed out.");
    },
    onError: fail,
  });

  const [resetForm, setResetForm] = useState({ currentPassword: "", code: "" });
  const [enrol, setEnrol] = useState<{
    secret: string;
    otpauthUri: string;
  } | null>(null);
  const [newCode, setNewCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const beginReset = useMutation({
    mutationFn: () =>
      api.beginReset2fa({
        sessionToken: token,
        currentPassword: resetForm.currentPassword,
        code: resetForm.code.trim(),
      }),
    onSuccess: (r) => {
      setEnrol(r);
      setNotice("");
    },
    onError: fail,
  });
  const confirmReset = useMutation({
    mutationFn: () =>
      api.confirmReset2fa({ sessionToken: token, code: newCode.trim() }),
    onSuccess: (r) => {
      setRecoveryCodes(r.recoveryCodes);
      setEnrol(null);
      setResetForm({ currentPassword: "", code: "" });
      setNewCode("");
      setNotice(
        "Authenticator replaced. Save the new recovery codes below — the old ones no longer work.",
      );
    },
    onError: fail,
  });

  return (
    <div className="grid gap-5">
      <div className="pf-card p-5">
        <h3 className="pf-display text-xl font-bold">
          How your login is protected
        </h3>
        <p className="pf-dim mt-2 leading-relaxed text-[15px]">
          There is no login button anywhere on the public site. Admin opens only
          from the hidden owner-access entry, and only after — at every login,
          in this order — entering the 6-digit code from the authenticator
          account saved at setup (or a one-time recovery code), and finally your
          password. The QR code is never shown at login; it appears only during
          first-time setup or when you replace the authenticator below. There is
          no email verification step. Sessions expire after 8 hours, and
          repeated wrong attempts lock login for 15 minutes.
        </p>
      </div>

      <form
        className="pf-card p-5 grid gap-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (pwForm.newPassword !== pwForm.confirm) {
            setNotice("The new passwords do not match.");
            return;
          }
          setNotice("");
          changePassword.mutate();
        }}
      >
        <h3 className="pf-display text-xl font-bold">Change password</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Current password">
            <input
              aria-label="Current password"
              type="password"
              autoComplete="current-password"
              className="pf-input"
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, currentPassword: e.target.value })
              }
            />
          </Field>
          <Field label="Authenticator code">
            <input
              aria-label="Authenticator code for password change"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="pf-input pf-code-input"
              value={pwForm.code}
              onChange={(e) =>
                setPwForm({
                  ...pwForm,
                  code: e.target.value.replace(/[^\d]/g, "").slice(0, 6),
                })
              }
              placeholder="123456"
            />
          </Field>
          <Field label="New password">
            <input
              aria-label="New password"
              type="password"
              autoComplete="new-password"
              className="pf-input"
              value={pwForm.newPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, newPassword: e.target.value })
              }
            />
          </Field>
          <Field label="Confirm new password">
            <input
              aria-label="Confirm new password"
              type="password"
              autoComplete="new-password"
              className="pf-input"
              value={pwForm.confirm}
              onChange={(e) =>
                setPwForm({ ...pwForm, confirm: e.target.value })
              }
            />
          </Field>
        </div>
        <div>
          <button
            type="submit"
            className="pf-btn pf-btn-solid"
            disabled={changePassword.isPending}
          >
            {changePassword.isPending ? "Changing…" : "Change password"}
          </button>
        </div>
      </form>

      <div className="pf-card p-5 grid gap-4">
        <h3 className="pf-display text-xl font-bold">
          Replace authenticator (reset 2-step)
        </h3>
        {!enrol ? (
          <form
            className="grid gap-4"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              setNotice("");
              beginReset.mutate();
            }}
          >
            <p className="pf-dim text-[15px] leading-relaxed">
              Confirm with your current password and a code from your current
              authenticator, then enrol the new one. Your recovery codes are
              replaced too.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Current password">
                <input
                  aria-label="Current password for authenticator reset"
                  type="password"
                  autoComplete="current-password"
                  className="pf-input"
                  value={resetForm.currentPassword}
                  onChange={(e) =>
                    setResetForm({
                      ...resetForm,
                      currentPassword: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Current authenticator code">
                <input
                  aria-label="Current authenticator code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="pf-input pf-code-input"
                  value={resetForm.code}
                  onChange={(e) =>
                    setResetForm({
                      ...resetForm,
                      code: e.target.value.replace(/[^\d]/g, "").slice(0, 6),
                    })
                  }
                  placeholder="123456"
                />
              </Field>
            </div>
            <div>
              <button
                type="submit"
                className="pf-btn pf-btn-solid"
                disabled={beginReset.isPending}
              >
                {beginReset.isPending
                  ? "Checking…"
                  : "Start authenticator reset"}
              </button>
            </div>
          </form>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              setNotice("");
              confirmReset.mutate();
            }}
          >
            <p className="pf-dim text-[15px] leading-relaxed">
              Scan this QR code with the new authenticator, then enter its
              6-digit code.
            </p>
            <div className="pf-qr">
              <QRCode
                value={enrol.otpauthUri}
                size={196}
                aria-label="New authenticator enrolment QR code"
              />
            </div>
            <p className="pf-dim text-sm">
              Secret key (only if you cannot scan):
            </p>
            <p className="pf-mono text-[15px] break-all select-all">
              {enrol.secret}
            </p>
            <Field label="Code from the new authenticator">
              <input
                aria-label="Code from the new authenticator"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="pf-input pf-code-input"
                value={newCode}
                onChange={(e) =>
                  setNewCode(e.target.value.replace(/[^\d]/g, "").slice(0, 6))
                }
                placeholder="123456"
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="pf-btn pf-btn-solid"
                disabled={confirmReset.isPending}
              >
                {confirmReset.isPending
                  ? "Verifying…"
                  : "Verify and replace authenticator"}
              </button>
              <button
                type="button"
                className="pf-btn"
                onClick={() => setEnrol(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
        {recoveryCodes ? (
          <div>
            <h4 className="pf-display text-lg font-bold">
              New recovery codes — save them now
            </h4>
            <ul
              className="pf-recovery-grid mt-3"
              aria-label="New recovery codes"
            >
              {recoveryCodes.map((c) => (
                <li key={c} className="pf-mono">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {notice ? (
        <p role="status" className="text-sm pf-dim">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

export function Admin({
  data,
  sessionToken,
  onLogout,
  onSessionTokenChange,
  onClose,
}: {
  data: Portfolio;
  sessionToken: string;
  onLogout: () => void;
  onSessionTokenChange: (token: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("Inbox");
  return (
    <main className="mx-auto max-w-6xl px-5 py-10 pb-32">
      <p className="pf-mono text-[13px] uppercase tracking-[.22em] pf-accent">
        Admin panel
      </p>
      <h1 className="pf-display text-4xl font-bold mt-2">
        Manage your portfolio
      </h1>
      <p className="pf-dim mt-2 max-w-2xl">
        Anything you change here appears on the portfolio immediately. You are
        logged in with authenticator code + password; this session expires after
        8 hours.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a
          href="#top"
          className="pf-btn"
          onClick={(e) => {
            e.preventDefault();
            onClose();
          }}
        >
          View site
        </a>
        <button type="button" className="pf-btn" onClick={onLogout}>
          Log out
        </button>
      </div>
      <div
        className="mt-7 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Admin sections"
      >
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "pf-btn pf-btn-solid" : "pf-btn"}
            onClick={() => setTab(t)}
          >
            {t}
            {t === "Inbox" && data.unreadCount > 0
              ? ` (${data.unreadCount})`
              : ""}
            {t === "Remarks" && data.pendingRemarkCount > 0
              ? ` (${data.pendingRemarkCount})`
              : ""}
          </button>
        ))}
      </div>
      <div className="mt-7">
        <SessionContext.Provider value={sessionToken}>
          {tab === "Inbox" ? <Inbox /> : null}
          {tab === "Remarks" ? <RemarksAdmin /> : null}
          {tab === "Projects" ? <ProjectsAdmin data={data} /> : null}
          {tab === "Skills" ? <SkillsAdmin data={data} /> : null}
          {tab === "Experience" ? <ExperienceAdmin data={data} /> : null}
          {tab === "Certifications" ? (
            <CertificationsAdmin data={data} />
          ) : null}
          {tab === "Media" ? <MediaAdmin /> : null}
          {tab === "Profile & CV" ? <ProfileAdmin data={data} /> : null}
          {tab === "Security" ? (
            <SecurityAdmin onSessionTokenChange={onSessionTokenChange} />
          ) : null}
        </SessionContext.Provider>
      </div>
    </main>
  );
}
