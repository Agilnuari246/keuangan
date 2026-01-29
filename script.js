let dataWarga = JSON.parse(localStorage.getItem("simpanPinjamRW32")) || [];

function getSimiliarity(s1, s2) {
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

const inputNama = document.getElementById("inputNama");
const suggestionBox = document.getElementById("suggestionBox");

inputNama.addEventListener("input", () => {
  const val = inputNama.value;
  suggestionBox.innerHTML = "";
  if (val.length < 2) {
    suggestionBox.style.display = "none";
    return;
  }
  const matches = dataWarga.filter(
    (w) =>
      w.nama.toLowerCase().includes(val.toLowerCase()) ||
      getSimiliarity(val, w.nama) <= 2,
  );
  if (matches.length > 0) {
    matches.forEach((m) => {
      const div = document.createElement("div");
      div.className = "suggest-item";
      div.innerText = m.nama;
      div.onclick = () => {
        inputNama.value = m.nama;
        suggestionBox.style.display = "none";
      };
      suggestionBox.appendChild(div);
    });
    suggestionBox.style.display = "block";
  } else {
    suggestionBox.style.display = "none";
  }
});

function prosesTransaksi() {
  const namaInput = inputNama.value.trim();
  const nominalRaw = document.getElementById("inputNominal").value;
  const jenis = document.querySelector('input[name="type"]:checked').value;
  const nominal = cleanNominal(nominalRaw);

  if (!namaInput || nominal <= 0)
    return Swal.fire("Error", "Input tidak valid!", "error");

  let exactMatch = dataWarga.find(
    (w) => w.nama.toLowerCase() === namaInput.toLowerCase(),
  );
  if (!exactMatch) {
    let similar = dataWarga.find((w) => getSimiliarity(namaInput, w.nama) <= 2);
    if (similar) {
      Swal.fire({
        title: "Nama Mirip?",
        text: `Maksud Anda "${similar.nama}"?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya",
        cancelButtonText: "Bukan",
      }).then((result) => {
        eksekusiSimpan(
          result.isConfirmed ? similar.nama : namaInput,
          nominal,
          jenis,
        );
      });
      return;
    }
  }
  eksekusiSimpan(exactMatch ? exactMatch.nama : namaInput, nominal, jenis);
}

function eksekusiSimpan(nama, nominal, jenis) {
  let index = dataWarga.findIndex(
    (w) => w.nama.toLowerCase() === nama.toLowerCase(),
  );
  if (index > -1) {
    if (jenis === "masuk") dataWarga[index].masuk += nominal;
    else {
      if (dataWarga[index].masuk - dataWarga[index].keluar < nominal)
        return Swal.fire("Gagal", "Saldo tidak cukup!", "error");
      dataWarga[index].keluar += nominal;
    }
  } else {
    dataWarga.push({
      nama,
      masuk: jenis === "masuk" ? nominal : 0,
      keluar: jenis === "keluar" ? nominal : 0,
    });
  }
  inputNama.value = "";
  document.getElementById("inputNominal").value = "";
  simpanKeStorage();
  Swal.fire({
    title: "Tersimpan!",
    icon: "success",
    timer: 1000,
    showConfirmButton: false,
  });
}

function updateData(index) {
  const warga = dataWarga[index];
  Swal.fire({
    title: "Edit Data",
    html: `
            <input id="swal-nama" class="swal2-input" placeholder="Nama" value="${warga.nama}" style="margin: 10px auto;">
            <input id="swal-masuk" class="swal2-input" placeholder="Simpanan" value="${new Intl.NumberFormat("id-ID").format(warga.masuk)}" style="margin: 10px auto;">
            <input id="swal-keluar" class="swal2-input" placeholder="Penarikan" value="${new Intl.NumberFormat("id-ID").format(warga.keluar)}" style="margin: 10px auto;">
        `,
    preConfirm: () => {
      return {
        nama: document.getElementById("swal-nama").value,
        masuk: cleanNominal(document.getElementById("swal-masuk").value),
        keluar: cleanNominal(document.getElementById("swal-keluar").value),
      };
    },
  }).then((result) => {
    if (result.isConfirmed) {
      dataWarga[index] = result.value;
      simpanKeStorage();
    }
  });
}

function hapusData(index) {
  Swal.fire({
    title: "Hapus?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Ya",
  }).then((res) => {
    if (res.isConfirmed) {
      dataWarga.splice(index, 1);
      simpanKeStorage();
    }
  });
}

function simpanKeStorage() {
  localStorage.setItem("simpanPinjamRW32", JSON.stringify(dataWarga));
  renderTabel();
}

function formatRupiah(angka) {
  return "Rp" + new Intl.NumberFormat("id-ID").format(angka);
}

function renderTabel(filter = "") {
  const tbody = document.getElementById("tabelBody");
  tbody.innerHTML = "";
  let tM = 0,
    tK = 0;

  dataWarga.forEach((item, index) => {
    if (!item.nama.toLowerCase().includes(filter.toLowerCase())) return;
    tM += item.masuk;
    tK += item.keluar;
    const saldo = item.masuk - item.keluar;

    tbody.innerHTML += `
            <tr>
                <td style="font-weight:600">${item.nama}</td>
                <td style="color:#10b981; font-weight:600">${new Intl.NumberFormat("id-ID").format(item.masuk)}</td>
                <td style="color:#ef4444; font-weight:600">${new Intl.NumberFormat("id-ID").format(item.keluar)}</td>
                <td style="font-weight:800">${formatRupiah(saldo)}</td>
                <td>
                    <div class="action-btns">
                        <button onclick="updateData(${index})" class="btn-icon btn-edit"><i data-lucide="edit-3"></i></button>
                        <button onclick="hapusData(${index})" class="btn-icon btn-del"><i data-lucide="trash-2"></i></button>
                    </div>
                </td>
            </tr>
        `;
  });

  lucide.createIcons();
  document.getElementById("totalMasuk").innerText = formatRupiah(tM);
  document.getElementById("totalKeluar").innerText = formatRupiah(tK);
  document.getElementById("totalSaldo").innerText = formatRupiah(tM - tK);
}

function cariData() {
  renderTabel(document.getElementById("cariWarga").value);
}

function exportExcel() {
  const ws = XLSX.utils.json_to_sheet(
    dataWarga.map((i) => ({
      Nama: i.nama,
      Simpanan: i.masuk,
      Penarikan: i.keluar,
      Saldo: i.masuk - i.keluar,
    })),
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, "Laporan_RW32.xlsx");
}

document.getElementById("uploadExcel").addEventListener("change", function (e) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
    const json = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    dataWarga = json.map((r) => ({
      nama: r.Nama || r.nama,
      masuk: r.Simpanan || r.masuk || 0,
      keluar: r.Penarikan || r.keluar || 0,
    }));
    simpanKeStorage();
  };
  reader.readAsArrayBuffer(e.target.files[0]);
});

renderTabel();
