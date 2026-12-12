const $ = (id) => document.getElementById(id);
let data = { followers: [], following: [], mutual: [], notBack: [], dontFollow: [], unfollowed: [] };
let activeTab = "notBack";
let previousSnapshot = null;

const normalize = (v) => String(v || "").trim().replace(/^@/, "").toLowerCase();
function collectUsernames(node, out = new Set()) {
  if (Array.isArray(node)) { node.forEach(x => collectUsernames(x, out)); return out; }
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node.string_list_data)) {
    for (const item of node.string_list_data) {
      if (item && item.value) out.add(normalize(item.value));
    }
  }
  if (node.username) out.add(normalize(node.username));
  for (const [key, value] of Object.entries(node)) {
    if (key !== "string_list_data" && value && typeof value === "object") collectUsernames(value, out);
  }
  return out;
}
function classifyFile(name, json) {
  const n = name.toLowerCase();
  if (n.includes("followers")) return "followers";
  if (n.includes("following")) return "following";
  // Also identify by common Instagram export structures if filenames were renamed.
  if (Array.isArray(json)) return "followers";
  if (json && Array.isArray(json.relationships_following)) return "following";
  return "unknown";
}
function instagramUrl(username) { return "https://www.instagram.com/" + encodeURIComponent(username) + "/"; }
function setStatus(message, error = false) {
  $("fileStatus").textContent = message;
  $("fileStatus").style.color = error ? "#ff8297" : "#55d7ff";
}
async function importFiles(fileList) {
  const files = [...fileList];
  if (!files.length) return;
  const followers = new Set(), following = new Set();
  let followerFiles = 0, followingFiles = 0;
  try {
    for (const file of files) {
      const parsed = JSON.parse(await file.text());
      const kind = classifyFile(file.name, parsed);
      const users = collectUsernames(parsed);
      if (kind === "followers") { users.forEach(x => followers.add(x)); followerFiles++; }
      else if (kind === "following") { users.forEach(x => following.add(x)); followingFiles++; }
    }
    if (!followerFiles || !followingFiles) {
      setStatus("Please select at least one followers JSON file and the following.json file.", true);
      return;
    }
    const f = [...followers].sort(), g = [...following].sort();
    const fSet = new Set(f), gSet = new Set(g);
    data.followers = f;
    data.following = g;
    data.mutual = g.filter(x => fSet.has(x));
    data.notBack = g.filter(x => !fSet.has(x));
    data.dontFollow = f.filter(x => !gSet.has(x));
    data.unfollowed = previousSnapshot ? previousSnapshot.followers.filter(x => !fSet.has(x)) : [];
    $("dashboard").classList.remove("hidden");
    render();
    setStatus(`Imported ${f.length} followers and ${g.length} following from ${followerFiles} follower file(s) and ${followingFiles} following file(s).`);
    $("dashboard").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    setStatus("Couldn't read one of those files. Make sure you selected Instagram JSON export files.", true);
  }
}
function render() {
  $("followersCount").textContent = data.followers.length.toLocaleString();
  $("followingCount").textContent = data.following.length.toLocaleString();
  $("mutualCount").textContent = data.mutual.length.toLocaleString();
  $("notBackCount").textContent = data.notBack.length.toLocaleString();
  $("dontFollowCount").textContent = data.dontFollow.length.toLocaleString();
  const rate = data.following.length ? Math.round(data.mutual.length / data.following.length * 100) : 0;
  $("mutualRate").textContent = rate + "%";
  $("differenceCount").textContent = (data.following.length - data.followers.length).toLocaleString();
  $("tabNotBack").textContent = data.notBack.length;
  $("tabMutual").textContent = data.mutual.length;
  $("tabDontFollow").textContent = data.dontFollow.length;
  $("tabFollowers").textContent = data.followers.length;
  $("tabFollowing").textContent = data.following.length;
  $("tabUnfollowed").textContent = data.unfollowed.length;
  renderList();
}
function renderList() {
  const query = normalize($("searchInput").value);
  const list = (data[activeTab] || []).filter(x => x.includes(query));
  $("listCount").textContent = `${list.length.toLocaleString()} account${list.length === 1 ? "" : "s"}`;
  $("userList").innerHTML = "";
  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = query ? "No usernames match your search." : (activeTab === "unfollowed" && !previousSnapshot ? "Save a snapshot, then import a newer export to compare." : "No accounts in this category.");
    $("userList").appendChild(empty);
    return;
  }
  const fragment = document.createDocumentFragment();
  list.forEach(username => {
    const row = document.createElement("div"); row.className = "user-row";
    const left = document.createElement("div"); left.className = "user-left";
    const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = username.slice(0, 1).toUpperCase();
    const info = document.createElement("div");
    const name = document.createElement("div"); name.className = "username"; name.textContent = "@" + username;
    const tag = document.createElement("div"); tag.className = "user-tag"; tag.textContent = "Instagram account";
    info.append(name, tag); left.append(avatar, info);
    const link = document.createElement("a"); link.className = "open-link"; link.href = instagramUrl(username); link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Open profile ↗";
    row.append(left, link); fragment.appendChild(row);
  });
  $("userList").appendChild(fragment);
}
function exportCsv() {
  const list = data[activeTab] || [];
  const csv = "username,instagram_url\\n" + list.map(x => `"${x.replace(/"/g, '""')}","${instagramUrl(x)}"`).join("\\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob); const a = document.createElement("a");
  a.href = url; a.download = `follow-tracker-${activeTab}.csv`; a.click(); URL.revokeObjectURL(url);
}
function saveSnapshot() {
  if (!data.followers.length && !data.following.length) { setStatus("Import your data before saving a snapshot.", true); return; }
  const snapshot = { followers: data.followers, following: data.following, savedAt: new Date().toISOString() };
  try {
    localStorage.setItem("followTrackerXSnapshot", JSON.stringify(snapshot));
    previousSnapshot = snapshot;
    setStatus("Snapshot saved privately in this browser. Import a future export to compare.");
  } catch { setStatus("Could not save snapshot. Your browser storage may be full or disabled.", true); }
}
function loadSnapshot() {
  try { previousSnapshot = JSON.parse(localStorage.getItem("followTrackerXSnapshot") || "null"); } catch { previousSnapshot = null; }
}
$("fileInput").addEventListener("change", e => importFiles(e.target.files));
$("searchInput").addEventListener("input", renderList);
$("tabs").addEventListener("click", e => {
  const button = e.target.closest("[data-tab]"); if (!button) return;
  activeTab = button.dataset.tab;
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === button));
  renderList();
});
$("exportBtn").addEventListener("click", exportCsv);
$("saveSnapshotBtn").addEventListener("click", saveSnapshot);
$("resetBtn").addEventListener("click", () => {
  data = { followers: [], following: [], mutual: [], notBack: [], dontFollow: [], unfollowed: [] };
  activeTab = "notBack"; $("dashboard").classList.add("hidden"); $("fileInput").value = ""; $("searchInput").value = "";
  setStatus("No files selected yet");
});
loadSnapshot();
