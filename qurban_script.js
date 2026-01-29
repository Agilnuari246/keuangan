let dataQurban = JSON.parse(localStorage.getItem("qurbanRW32"));

if (!dataQurban || !dataQurban.individu || !dataQurban.kelompok) {
  dataQurban = { individu: [], kelompok: [] };
}

function getSimilarity(s1, s2) {
  s1 = s1.toLowerCase().replace(/\s/g, "");
  s2 = s2.toLowerCase().replace(/\s/g, "");
  let costs = new Array();
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i == 0) costs[j] = j;
      else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1.charAt(i - 1) != s2.charAt(j - 1))
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
}

function formatInput(input) {
  let val = input.value.replace(/\D/g, "");
  if (val === "") {
    input.value = "";
    return;
  }
  input.value = new Intl.NumberFormat("id-ID").format(val);
}

function cleanNominal(str) {
  if (typeof str === "number") return str;
  let clean = str.replace(/[^\d]/g, "");
  return parseFloat(clean) || 0;
}

function updateTargetInput() {
  const pilihan = document.getElementById("pilihanQurban").value;
  const containerTarget = document.getElementById("containerTarget");
  const targetInput = document.getElementById("targetNominal");
  const groupSelect = document.getElementById("containerGroupSelect");

  if (pilihan.includes("Sapi")) {
    containerTarget.style.display = "none";
    groupSelect.style.display = "block";
    updateGroupDropdown();
  } else {
    containerTarget.style.display = "block";
    groupSelect.style.display = "none";
    if (pilihan === "Kambing") targetInput.value = "2.500.000";
    else if (pilihan === "Domba") targetInput.value = "2.300.000";
    else targetInput.value = "2.000.000";
  }
}

function updateGroupDropdown() {
  const select = document.getElementById("selectKelompok");
  const namaInput = document.getElementById("inputNama").value.toLowerCase();
  select.innerHTML =
    '<option value="">-- Pilih Kelompok (Opsional) --</option>';

  let suggestedGroup = "";
  dataQurban.kelompok.forEach((k) => {
    const option = document.createElement("option");
    option.value = k.nama;
    option.text = k.nama;

    const isMember = k.anggota.some((m) => m.nama.toLowerCase() === namaInput);
    if (isMember) suggestedGroup = k.nama;

    select.appendChild(option);
  });

  if (suggestedGroup) select.value = suggestedGroup;
}

document.getElementById("inputNama").addEventListener("input", () => {
  if (document.getElementById("pilihanQurban").value.includes("Sapi")) {
    updateGroupDropdown();
  }
});

function buatKelompokBaru() {
  Swal.fire({
    title: "Buat Kelompok Sapi",
    width: "600px",
    html: `
            <input id="nama-kelompok" class="swal2-input" placeholder="Nama Kelompok">
            <input id="target-kelompok" class="swal2-input" value="24.500.000" onkeyup="formatInput(this)">
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:10px;">
                ${[1, 2, 3, 4, 5, 6, 7].map((i) => `<input id="m${i}" class="swal2-input" style="margin:5px 0;" placeholder="Anggota ${i}">`).join("")}
            </div>
        `,
    preConfirm: () => {
      const nama = document.getElementById("nama-kelompok").value.trim();
      const target = cleanNominal(
        document.getElementById("target-kelompok").value,
      );
      const m = [];
      for (let i = 1; i <= 7; i++) {
        const val = document.getElementById(`m${i}`).value.trim();
        if (val) m.push(val);
      }
      if (!nama || m.length === 0)
        return Swal.showValidationMessage("Nama & Anggota wajib diisi!");
      return { nama, target, anggota: m };
    },
  }).then((result) => {
    if (result.isConfirmed) {
      dataQurban.kelompok.push({
        nama: result.value.nama,
        target: result.value.target,
        anggota: result.value.anggota.map((n) => ({ nama: n, saldo: 0 })),
      });
      simpanKeStorage();
    }
  });
}

function editKelompok(index) {
  const kel = dataQurban.kelompok[index];
  Swal.fire({
    title: "Edit Kelompok",
    width: "600px",
    html: `
            <input id="edit-nama-kel" class="swal2-input" value="${kel.nama}">
            <input id="edit-target-kel" class="swal2-input" value="${new Intl.NumberFormat("id-ID").format(kel.target)}" onkeyup="formatInput(this)">
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:10px;">
                ${[0, 1, 2, 3, 4, 5, 6]
                  .map((i) => {
                    const val = kel.anggota[i] ? kel.anggota[i].nama : "";
                    const saldo = kel.anggota[i] ? kel.anggota[i].saldo : 0;
                    return `<div style="text-align:left">
                                <input id="em${i}" class="swal2-input" style="margin:5px 0; font-size:0.8rem;" value="${val}" placeholder="Anggota ${i + 1}">
                                <input id="es${i}" type="hidden" value="${saldo}">
                            </div>`;
                  })
                  .join("")}
            </div>
        `,
    preConfirm: () => {
      const nama = document.getElementById("edit-nama-kel").value.trim();
      const target = cleanNominal(
        document.getElementById("edit-target-kel").value,
      );
      const m = [];
      for (let i = 0; i < 7; i++) {
        const n = document.getElementById(`em${i}`).value.trim();
        const s = parseFloat(document.getElementById(`es${i}`).value) || 0;
        if (n) m.push({ nama: n, saldo: s });
      }
      return { nama, target, anggota: m };
    },
  }).then((result) => {
    if (result.isConfirmed) {
      dataQurban.kelompok[index] = result.value;
      simpanKeStorage();
    }
  });
}

function prosesTabungan() {
  const namaInput = document.getElementById("inputNama").value.trim();
  const nominal = cleanNominal(document.getElementById("inputNominal").value);
  const jenis = document.getElementById("pilihanQurban").value;
  const targetIndividu = cleanNominal(
    document.getElementById("targetNominal").value,
  );
  const kelompokManual = document.getElementById("selectKelompok").value;

  if (!namaInput || nominal <= 0)
    return Swal.fire("Error", "Input tidak valid!", "error");

  let targetKelompok = null;
  if (kelompokManual) {
    targetKelompok = dataQurban.kelompok.find((k) => k.nama === kelompokManual);
  } else {
    dataQurban.kelompok.forEach((kel) => {
      if (
        kel.anggota.some(
          (m) => m.nama.toLowerCase() === namaInput.toLowerCase(),
        )
      ) {
        targetKelompok = kel;
      }
    });
  }

  if (targetKelompok) {
    let member = targetKelompok.anggota.find(
      (m) => m.nama.toLowerCase() === namaInput.toLowerCase(),
    );
    if (member) {
      member.saldo += nominal;
    } else {
      return Swal.fire(
        "Info",
        `Nama ${namaInput} tidak terdaftar di ${targetKelompok.nama}. Tambahkan anggota lewat menu Edit Kelompok.`,
        "warning",
      );
    }
  } else {
    if (jenis.includes("Sapi"))
      return Swal.fire(
        "Gagal",
        "Pilih kelompok atau daftarkan nama ke kelompok sapi.",
        "error",
      );
    let ind = dataQurban.individu.find(
      (i) => i.nama.toLowerCase() === namaInput.toLowerCase(),
    );
    if (ind) ind.saldo += nominal;
    else
      dataQurban.individu.push({
        nama: namaInput,
        jenis,
        target: targetIndividu,
        saldo: nominal,
      });
  }

  simpanKeStorage();
  document.getElementById("inputNama").value = "";
  document.getElementById("inputNominal").value = "";
  Swal.fire("Berhasil!", "Setoran disimpan.", "success");
}

function simpanKeStorage() {
  localStorage.setItem("qurbanRW32", JSON.stringify(dataQurban));
  renderTabel();
}

function renderTabel() {
  const tbody = document.getElementById("tabelBody");
  const tbodyKel = document.getElementById("tabelKelompokBody");
  tbody.innerHTML = "";
  tbodyKel.innerHTML = "";
  let tSaldo = 0;
  let tSiap = 0;

  dataQurban.kelompok.forEach((kel, index) => {
    const total = kel.anggota.reduce((sum, m) => sum + m.saldo, 0);
    tSaldo += total;
    const persen = Math.min((total / kel.target) * 100, 100);
    if (persen >= 100) tSiap++;
    tbodyKel.innerHTML += `
            <tr>
                <td>
                    <details>
                        <summary style="cursor:pointer; font-weight:700;">${kel.nama} (${kel.anggota.length} Org)</summary>
                        <div style="padding:10px; background:#f8fafc; border-radius:10px; margin-top:5px;">
                            ${kel.anggota.map((m) => `<div class="member-list-item"><span>${m.nama}</span><span>Rp${new Intl.NumberFormat("id-ID").format(m.saldo)}</span></div>`).join("")}
                        </div>
                    </details>
                </td>
                <td style="font-weight:700">Rp${new Intl.NumberFormat("id-ID").format(total)}</td>
                <td><div class="progress-container"><div class="progress-bar" style="width:${persen}%; background:#f59e0b;"></div></div></td>
                <td>
                    <div class="action-btns">
                        <button onclick="editKelompok(${index})" class="btn-icon btn-edit"><i data-lucide="edit-3" style="width:14px"></i></button>
                        <button onclick="hapusItem('kelompok', ${index})" class="btn-trash" style="border:none; background:none; color:red; cursor:pointer;"><i data-lucide="trash-2"></i></button>
                    </div>
                </td>
            </tr>`;
  });

  dataQurban.individu.forEach((item, index) => {
    tSaldo += item.saldo;
    const persen = Math.min((item.saldo / item.target) * 100, 100);
    if (persen >= 100) tSiap++;
    tbody.innerHTML += `<tr><td><b>${item.nama}</b><br><small>${item.jenis}</small></td><td>Rp${new Intl.NumberFormat("id-ID").format(item.saldo)}</td><td><div class="progress-container"><div class="progress-bar" style="width:${persen}%"></div></div></td><td><button onclick="hapusItem('individu', ${index})" style="border:none; background:none; color:red; cursor:pointer;"><i data-lucide="trash-2"></i></button></td></tr>`;
  });

  lucide.createIcons();
  document.getElementById("totalPeserta").innerText =
    dataQurban.individu.length +
    dataQurban.kelompok.reduce((a, b) => a + b.anggota.length, 0);
  document.getElementById("totalTerkumpul").innerText =
    "Rp" + new Intl.NumberFormat("id-ID").format(tSaldo);
  document.getElementById("totalSiap").innerText = tSiap;
}

function hapusItem(type, index) {
  Swal.fire({ title: "Hapus?", icon: "warning", showCancelButton: true }).then(
    (res) => {
      if (res.isConfirmed) {
        dataQurban[type].splice(index, 1);
        simpanKeStorage();
      }
    },
  );
}

function exportExcel() {
  let exportData = [];
  dataQurban.individu.forEach((i) =>
    exportData.push({
      Kategori: "Individu",
      Nama: i.nama,
      Saldo: i.saldo,
      Target: i.target,
    }),
  );
  dataQurban.kelompok.forEach((k) =>
    k.anggota.forEach((a) =>
      exportData.push({ Kelompok: k.nama, Nama: a.nama, Saldo: a.saldo }),
    ),
  );
  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap");
  XLSX.writeFile(wb, "Laporan_Qurban_RW32.xlsx");
}

function cariData() {
  renderTabel(document.getElementById("cariWarga").value);
}
renderTabel();
updateTargetInput();
