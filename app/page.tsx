"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Music = { title: string; artist: string; cover?: string; url?: string; audio?: string; audioName?: string };
type Note = { id: number; type: string; title: string; excerpt: string; tag: string; date: string; color: string; accent: string; visual: string; links?: string[]; link?: string; image?: string; music?: Music };

const starterNotes: Note[] = [
  { id: 1, type: "Research trail", title: "The internet was once a garden", excerpt: "Following the strange, generous history of hyperlinks — from Xanadu to the web we got.", tag: "internet histories", date: "Today, 10:42", color: "coral", accent: "✦", visual: "orbit" },
  { id: 2, type: "Found object", title: "A small archive of lost interfaces", excerpt: "The soft glow of old software, and what skeuomorphism was trying to tell us.", tag: "design archaeology", date: "Yesterday", color: "lilac", accent: "⌁", visual: "window" },
  { id: 3, type: "Listening note", title: "Music for reading about machines", excerpt: "A tiny listening room for warm synths, patient drums, and thinking slowly.", tag: "soundtrack", date: "12 Nov 2026", color: "yellow", accent: "♫", visual: "record" },
];

const filters = ["All notes", "Research", "Fragments", "Listening"];

function noteLinks(note: Note) {
  return note.links?.length ? note.links : note.link ? [note.link] : [];
}

export default function Home() {
  const [notes, setNotes] = useState<Note[]>(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("amor-fati-notes");
      if (saved) {
        try { return JSON.parse(saved) as Note[]; } catch { /* start fresh */ }
      }
    }
    return starterNotes;
  });
  const [activeFilter, setActiveFilter] = useState("All notes");
  const [showCompose, setShowCompose] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [shareMessage, setShareMessage] = useState("");
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [draftLinks, setDraftLinks] = useState<string[]>([]);
  const [confirmedLinks, setConfirmedLinks] = useState<boolean[]>([]);
  const [imagePreview, setImagePreview] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [showMusicInput, setShowMusicInput] = useState(false);
  const [musicDraft, setMusicDraft] = useState<Music>({ title: "", artist: "", cover: "", url: "" });
  const [audioPreview, setAudioPreview] = useState("");
  const [audioName, setAudioName] = useState("");
  const audioInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [activeMusic, setActiveMusic] = useState<Note | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState({ title: "", excerpt: "", type: "Research trail", link: "" });
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toUpperCase();

  useEffect(() => {
    try {
      window.localStorage.setItem("amor-fati-notes", JSON.stringify(notes));
    } catch (error) {
      // Browser storage is intentionally small. Keep the durable notebook light
      // if an uploaded image/audio attachment would exceed the quota.
      try {
        const lightweightNotes = notes.map(({ image, music, ...note }) => ({
          ...note,
          music: music ? { ...music, audio: undefined } : undefined,
        }));
        window.localStorage.setItem("amor-fati-notes", JSON.stringify(lightweightNotes));
      } catch {
        // A full browser store should never break the writing experience.
        try { window.localStorage.removeItem("amor-fati-notes"); } catch { /* ignore storage failures */ }
      }
    }
  }, [notes]);

  const visibleNotes = useMemo(() => notes.filter((note) => {
    const matchesFilter = activeFilter === "All notes" || (activeFilter === "Research" && note.type === "Research trail") || (activeFilter === "Listening" && note.type === "Listening note") || (activeFilter === "Fragments" && note.type === "Found object");
    const matchesSearch = `${note.title} ${note.excerpt} ${note.tag}`.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  }), [activeFilter, notes, search]);

  function addNote() {
    if (!draft.title.trim()) return;
    const newNote: Note = { id: Date.now(), type: draft.type, title: draft.title, excerpt: draft.excerpt || "A new thought, still becoming itself.", tag: "new fragment", date: "Just now", color: "mint", accent: "✦", visual: "spark", links: draftLinks.map((link) => link.trim()).filter(Boolean), image: imagePreview || undefined, music: musicDraft.title.trim() ? { ...musicDraft, title: musicDraft.title.trim(), artist: musicDraft.artist.trim() || "Unknown artist", cover: musicDraft.cover?.trim() || undefined, url: musicDraft.url?.trim() || undefined, audio: audioPreview || undefined, audioName: audioName || undefined } : undefined };
    setNotes([newNote, ...notes]);
    if (newNote.music?.audio) { setActiveMusic(newNote); setIsPlaying(true); }
    setDraft({ title: "", excerpt: "", type: "Research trail", link: "" });
    setShowLinkInput(false);
    setDraftLinks([]);
    setConfirmedLinks([]);
    setImagePreview("");
    setMusicDraft({ title: "", artist: "", cover: "", url: "" });
    setAudioPreview("");
    setAudioName("");
    setShowMusicInput(false);
    setShowCompose(false);
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImagePreview(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
  }

  function handleAudioChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAudioPreview(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
    setAudioName(file.name);
  }

  useEffect(() => {
    const player = audioRef.current;
    if (!player || !activeMusic?.music?.audio) return;
    player.src = activeMusic.music.audio;
    if (isPlaying) player.play().catch(() => setIsPlaying(false));
  }, [activeMusic, isPlaying]);

  function confirmLink(index: number) {
    if (!draftLinks[index]?.trim()) return;
    setConfirmedLinks((current) => current.map((confirmed, itemIndex) => itemIndex === index ? true : confirmed));
  }

  async function shareNote(note: Note) {
    const shareData = { title: note.title, text: note.excerpt, url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareMessage("Thought shared");
      } else {
        await navigator.clipboard.writeText(`${note.title}\n\n${note.excerpt}\n\n${window.location.href}`);
        setShareMessage("Link copied to clipboard");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareMessage("Could not share this thought");
    }
  }

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">✳</span><span>amor fati</span></div>
      <p className="aside-intro">A living notebook for the things that make you pause.</p>
      <div className="sidebar-art" aria-hidden="true"><span className="art-sun">✳</span><span className="art-spark spark-one">✦</span><span className="art-spark spark-two">·</span><div className="art-shelf shelf-one"><i /><i /><i /></div><div className="art-shelf shelf-two"><i /><i /></div><span className="art-note">stay curious</span></div>
      <nav className="nav"><button className="nav-item active"><span>◌</span><em>My desk</em><b>03</b></button><button className="nav-item"><span>⌑</span><em>Collections</em><b>06</b></button><button className="nav-item"><span>◒</span><em>Listening room</em></button><button className="nav-item"><span>↗</span><em>Shared outbox</em></button></nav>
      <div className="sidebar-bottom"><div className="pulse"><span className="pulse-dot" /> public by default</div><button className="profile"><span className="avatar">N</span><span><strong>njeri’s notebook</strong><small>open to the world</small></span><span className="dots">•••</span></button></div>
    </aside>
    <section className="content">
      <header className="topbar"><div className="crumb">MY DESK <span>/</span> ALL NOTES</div><div className="top-actions"><label className="search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the notebook" /></label><button className="icon-button">⌘ K</button><button className="share-button">Share desk ↗</button></div></header>
      <div className="intro-row"><div><p className="eyebrow">{today} <span className="spark">✦</span></p><h1>Come in, <em>stay curious.</em></h1><p className="lede">A soft place to put the internet, your half-formed theories,<br className="desktop" /> and the beautiful things you don’t want to lose.</p></div><button className="compose" onClick={() => setShowCompose(true)}><span>＋</span> New thought</button></div>
      <section className="stats"><div><strong>{notes.length.toString().padStart(2, "0")}</strong><span>notes in orbit</span></div><div><strong>06</strong><span>open threads</span></div><div><strong>∞</strong><span>rabbit holes</span></div><div className="quote">“The work is to keep<br /><em>the world strange.</em>”</div></section>
      <div className="filter-row"><div className="filters">{filters.map((filter) => <button key={filter} className={filter === activeFilter ? "filter active" : "filter"} onClick={() => setActiveFilter(filter)}>{filter}</button>)}</div><button className="sort">Recently touched <span>⌄</span></button></div>
      <section className="notes-grid">{visibleNotes.map((note, index) => <article className={`note-card ${note.color} ${index === 0 ? "featured" : ""}`} key={note.id}><div className="card-head"><span className="type">{note.type}</span><button className="more">•••</button></div><div className={`visual ${note.visual}`} style={note.image ? { backgroundImage: `url(${note.image})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}><span>{note.image ? "" : note.accent}</span>{!note.image && note.visual === "record" && <div className="record-line" />}{!note.image && note.visual === "window" && <><i /><i /><i /></>}</div><div className="card-copy"><div className="tag">#{note.tag}</div><h2>{note.title}</h2><p>{note.excerpt}</p>{noteLinks(note).map((link) => <a className="note-link" href={link} target="_blank" rel="noreferrer" key={link}>Open source link ↗</a>)}{note.music && <div className="music-chip">{note.music.cover ? <img src={note.music.cover} alt="" /> : <span className="music-icon">♫</span>}<span><strong>{note.music.title}</strong><small>{note.music.artist}</small></span></div>}<div className="card-foot"><span>{note.date}</span><button onClick={() => setSelectedNote(note)}>Open note ↗</button></div></div></article>)}<button className="empty-card" onClick={() => setShowCompose(true)}><span>＋</span><strong>Leave a loose thought</strong><small>text, link, image, voice memo…<br />let it be a little unfinished.</small></button></section>
      <footer><span>made for wandering minds</span><span>amor fati · {new Date().getFullYear()}</span></footer>
    </section>
    {showCompose && <div className="modal-backdrop" onClick={() => setShowCompose(false)}><div className="composer" onClick={(e) => e.stopPropagation()}><div className="composer-top"><span>NEW THOUGHT</span><button onClick={() => setShowCompose(false)}>×</button></div><h2>What are you wondering about?</h2><input autoFocus value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Give this thought a name…" /><textarea value={draft.excerpt} onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })} placeholder="Let the first sentence be messy. You can bring in links, images, video, or a song after this…" />{showLinkInput && <div className="link-stack">{draftLinks.map((link, index) => <div className="link-entry" key={index}><input className="attachment-input" type="url" value={link} onBlur={() => confirmLink(index)} onChange={(e) => { setDraftLinks(draftLinks.map((item, itemIndex) => itemIndex === index ? e.target.value : item)); setConfirmedLinks(confirmedLinks.map((confirmed, itemIndex) => itemIndex === index ? false : confirmed)); }} placeholder={`Source link ${index + 1} · https://example.com`} />{confirmedLinks[index] && <span className="link-confirmed"><span className="checkmark">✓</span> link registered</span>}</div>)}<button className="add-another" onClick={() => { setDraftLinks([...draftLinks, ""]); setConfirmedLinks([...confirmedLinks, false]); }}>＋ Add another link</button></div>}{imagePreview && <div className="image-preview"><img src={imagePreview} alt="Selected attachment preview" /><span>image ready to pin</span></div>}<input ref={imageInputRef} className="visually-hidden" type="file" accept="image/*" onChange={handleImageChange} />{showMusicInput && <div className="music-form"><input value={musicDraft.title} onChange={(e) => setMusicDraft({ ...musicDraft, title: e.target.value })} placeholder="Song or album title" /><input value={musicDraft.artist} onChange={(e) => setMusicDraft({ ...musicDraft, artist: e.target.value })} placeholder="Artist" /><input type="url" value={musicDraft.cover} onChange={(e) => setMusicDraft({ ...musicDraft, cover: e.target.value })} placeholder="Album cover URL (optional)" /><input type="url" value={musicDraft.url} onChange={(e) => setMusicDraft({ ...musicDraft, url: e.target.value })} placeholder="Spotify or YouTube link (optional)" /><input ref={audioInputRef} className="visually-hidden" type="file" accept="audio/*" onChange={handleAudioChange} /><button className="audio-picker" onClick={() => audioInputRef.current?.click()}>◉ {audioName ? `Change audio · ${audioName}` : "Choose an audio file"}</button>{audioName && <span className="music-ready">♫ audio ready — it will start when you pin this thought</span>}<span className="music-ready">♫ listening room attachment</span></div>}<div className="composer-tools"><button onClick={() => { setShowLinkInput(true); if (!draftLinks.length) { setDraftLinks([""]); setConfirmedLinks([false]); } }}>＋ {showLinkInput ? "Add another link" : "Add links"}</button><button onClick={() => imageInputRef.current?.click()}>▧ {imagePreview ? "Change image" : "Add image"}</button><button onClick={() => setShowMusicInput(!showMusicInput)}>♫ {showMusicInput ? "Edit music" : "Add music"}</button><select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}><option>Research trail</option><option>Found object</option><option>Listening note</option></select></div><button className="save" onClick={addNote}>Pin to my desk <span>↗</span></button></div></div>}
    {selectedNote && <div className="modal-backdrop" onClick={() => setSelectedNote(null)}><article className={`note-reader ${selectedNote.color}`} onClick={(e) => e.stopPropagation()}><div className="reader-art" style={selectedNote.image ? { backgroundImage: `url(${selectedNote.image})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}><span>{selectedNote.image ? "" : selectedNote.accent}</span></div><div className="reader-copy"><div className="composer-top"><span>{selectedNote.type}</span><button onClick={() => setSelectedNote(null)}>×</button></div><div className="tag">#{selectedNote.tag}</div><h2>{selectedNote.title}</h2><p className="reader-excerpt">{selectedNote.excerpt}</p>{noteLinks(selectedNote).map((link) => <a className="reader-link" href={link} target="_blank" rel="noreferrer" key={link}>Visit attached source ↗</a>)}{selectedNote.music && <div className="reader-music">{selectedNote.music.cover && <img src={selectedNote.music.cover} alt="" />}<div><span>♫ listening room</span><strong>{selectedNote.music.title}</strong><small>{selectedNote.music.artist}</small>{selectedNote.music.url && <a href={selectedNote.music.url} target="_blank" rel="noreferrer">Play attached music ↗</a>}</div></div>}<div className="reader-meta"><span>touched {selectedNote.date.toLowerCase()}</span><span>public note</span></div><div className="reader-actions"><button className="reader-close" onClick={() => setSelectedNote(null)}>Back to the desk</button><button className="reader-share" onClick={() => shareNote(selectedNote)}>Share this thought ↗</button></div>{shareMessage && <p className="share-message" role="status">{shareMessage}</p>}</div></article></div>}
    {activeMusic?.music?.audio && <div className="now-playing"><audio ref={audioRef} onEnded={() => setIsPlaying(false)} /><div className={`mini-disc ${isPlaying ? "playing" : ""}`} style={activeMusic.music.cover ? { backgroundImage: `url(${activeMusic.music.cover})` } : undefined}><span>♫</span></div><div className="now-copy"><span>now playing</span><strong>{activeMusic.music.title}</strong><small>{activeMusic.music.artist}</small></div><button className="play-toggle" onClick={() => { const player = audioRef.current; if (!player) return; if (isPlaying) { player.pause(); setIsPlaying(false); } else { player.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false)); } }} aria-label={isPlaying ? "Pause song" : "Play song"}>{isPlaying ? "Ⅱ" : "▶"}</button></div>}
  </main>;
}
