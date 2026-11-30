// vn-quick-volume.js — 故事中「聲音」快顯選單的音量滑桿
// 只負責把主音量／背景音樂音量接上既有控制層，不新增任何聲音或設定欄位。

export function bindQuickVolume(bar, { audioCoordinator, bgmPlayer }) {
  if (!bar) return;
  const master = bar.querySelector('#vnPopMasterVol');
  const masterVal = bar.querySelector('#vnPopMasterVolVal');
  const bgm = bar.querySelector('#vnPopBgmVol');
  const bgmVal = bar.querySelector('#vnPopBgmVolVal');

  if (master) {
    master.oninput = (e) => {
      e.stopPropagation();
      const snap = audioCoordinator.setMasterVolume(Number(master.value) / 100);
      const pct = Math.round(snap.masterVolume * 100);
      if (masterVal) masterVal.textContent = ` ${pct}%`;
      const settingsSlider = document.getElementById('vnMasterVolume');
      if (settingsSlider) settingsSlider.value = String(pct);
      const settingsVal = document.getElementById('vnMasterVolumeVal');
      if (settingsVal) settingsVal.textContent = ` ${pct}%`;
    };
  }
  if (bgm) {
    bgm.oninput = (e) => {
      e.stopPropagation();
      const v = Math.max(0, Math.min(1, Number(bgm.value) / 100));
      bgmPlayer.updatePreference({ volume: v });
      const pct = Math.round(v * 100);
      if (bgmVal) bgmVal.textContent = ` ${pct}%`;
      const settingsSlider = document.getElementById('vnBgmVolume');
      if (settingsSlider) settingsSlider.value = String(pct);
      const settingsVal = document.getElementById('vnBgmVolumeVal');
      if (settingsVal) settingsVal.textContent = ` ${pct}%`;
    };
  }
}

export function syncQuickVolume(bar, { audioCoordinator, bgmPlayer, activeElement = null }) {
  if (!bar) return;
  const master = bar.querySelector('#vnPopMasterVol');
  const masterVal = bar.querySelector('#vnPopMasterVolVal');
  if (master) {
    const pct = Math.round(audioCoordinator.masterVolume * 100);
    if (activeElement !== master) master.value = String(pct);
    if (masterVal) masterVal.textContent = ` ${pct}%`;
  }
  const bgm = bar.querySelector('#vnPopBgmVol');
  const bgmVal = bar.querySelector('#vnPopBgmVolVal');
  if (bgm) {
    const pct = Math.round(bgmPlayer.getSnapshot().volume * 100);
    if (activeElement !== bgm) bgm.value = String(pct);
    if (bgmVal) bgmVal.textContent = ` ${pct}%`;
  }
}
