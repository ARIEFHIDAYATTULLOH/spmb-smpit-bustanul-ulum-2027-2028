'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Copy, Download, FileUp, LoaderCircle, ShieldCheck } from 'lucide-react';

type Wave = { id: string; code: string; name: string; description?: string | null; startsAt?: string | null; endsAt?: string | null; quota?: number | null };
type Requirement = { type: string; label: string; description?: string | null; isRequired: boolean; maxSizeBytes: number; allowedMimeTypes: string[] };
type Options = { available: boolean; academicYear?: { code: string; name: string; registrationFeeFree: boolean }; waves?: Wave[]; documentRequirements?: Requirement[]; message?: string };
type Parent = { type: 'FATHER'|'MOTHER'|'GUARDIAN'; fullName: string; nik: string; occupation: string; education: string; phone: string; email: string; address: string };
type Applicant = { fullName: string; nickname: string; nik: string; nisn: string; gender: 'MALE'|'FEMALE'; birthPlace: string; birthDate: string; religion: string; address: string; village: string; district: string; regency: string; province: string; postalCode: string; phone: string; email: string };
type Result = { registrationNumber: string; accessCode: string; waveName: string };

const emptyParent = (type: Parent['type']): Parent => ({ type, fullName: '', nik: '', occupation: '', education: '', phone: '', email: '', address: '' });
const inputClass = 'mt-1.5 w-full rounded-xl border border-[#dce4dc] bg-white px-3.5 py-3 text-sm text-[#243b31] outline-none transition focus:border-[#0b5946] focus:ring-2 focus:ring-[#0b5946]/10';
const labelClass = 'block text-xs font-semibold text-[#52635a]';

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <label className={labelClass}>{label}{required ? <span className="text-red-600"> *</span> : null}{children}</label>;
}

export default function RegistrationPage() {
  const [options, setOptions] = useState<Options | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [step, setStep] = useState(0);
  const [waveId, setWaveId] = useState('');
  const [applicant, setApplicant] = useState<Applicant>({
    fullName:'', nickname:'', nik:'', nisn:'', gender:'MALE', birthPlace:'', birthDate:'', religion:'Islam',
    address:'', village:'', district:'', regency:'', province:'Lampung', postalCode:'', phone:'', email:'',
  });
  const [parents, setParents] = useState<Parent[]>([emptyParent('FATHER'), emptyParent('MOTHER')]);
  const [school, setSchool] = useState({ name:'', npsn:'', address:'', graduationYear: String(new Date().getFullYear()), examNumber:'' });
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    fetch('/api/registrations/options')
      .then(async (res) => setOptions((await res.json()) as Options))
      .catch(() => setOptions({ available:false, message:'Tidak dapat memuat informasi pendaftaran.' }))
      .finally(() => setLoadingOptions(false));
  }, []);

  const requirements = useMemo(() => options?.documentRequirements ?? [
    { type:'FAMILY_CARD', label:'Kartu Keluarga', isRequired:true, maxSizeBytes:5242880, allowedMimeTypes:['image/jpeg','image/png','application/pdf'] },
    { type:'BIRTH_CERTIFICATE', label:'Akta Kelahiran', isRequired:true, maxSizeBytes:5242880, allowedMimeTypes:['image/jpeg','image/png','application/pdf'] },
    { type:'PHOTO', label:'Pas Foto', isRequired:true, maxSizeBytes:5242880, allowedMimeTypes:['image/jpeg','image/png'] },
  ], [options]);

  function updateApplicant<K extends keyof Applicant>(key: K, value: Applicant[K]) {
    setApplicant((current) => ({ ...current, [key]: value }));
  }
  function updateParent(index: number, key: keyof Parent, value: string) {
    setParents((current) => current.map((parent, i) => i === index ? { ...parent, [key]: value } : parent));
  }
  function validateStep() {
    if (step === 0) {
      if (!waveId) return 'Pilih gelombang pendaftaran.';
      if (applicant.fullName.trim().length < 3 || !applicant.birthPlace.trim() || !applicant.birthDate) return 'Lengkapi nama dan data kelahiran calon murid.';
      if (!applicant.address.trim() || !applicant.village.trim() || !applicant.district.trim() || !applicant.regency.trim() || !applicant.province.trim()) return 'Lengkapi alamat calon murid.';
      if (applicant.nik && !/^\d{16}$/.test(applicant.nik)) return 'NIK calon murid harus terdiri dari 16 digit.';
      if (applicant.nisn && !/^\d{10}$/.test(applicant.nisn)) return 'NISN calon murid harus terdiri dari 10 digit.';
    }
    if (step === 1) {
      if (!parents.some((parent) => parent.fullName.trim().length >= 2)) return 'Isi setidaknya satu nama orang tua atau wali.';
      if (parents.some((parent) => parent.fullName.trim() && parent.nik && !/^\d{16}$/.test(parent.nik))) return 'NIK orang tua/wali harus 16 digit.';
      if (new Set(parents.filter((parent) => parent.fullName.trim()).map((parent) => parent.type)).size !== parents.filter((parent) => parent.fullName.trim()).length) return 'Jenis orang tua/wali tidak boleh sama.';
      if (school.name.trim().length < 2) return 'Isi nama sekolah asal.';
    }
    return '';
  }
  function nextStep() {
    const issue = validateStep();
    if (issue) { setError(issue); return; }
    setError('');
    setStep((current) => Math.min(2, current + 1));
  }

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const issue = validateStep();
    if (issue) { setError(issue); return; }
    setSubmitting(true);
    try {
      const response = await fetch('/api/registrations', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({
          waveId,
          consentAccepted: true,
          applicant,
          parents:parents.filter((parent) => parent.fullName.trim()).map((parent) => ({ ...parent, nik:parent.nik || undefined, email:parent.email || undefined })),
          previousSchool:{ ...school, graduationYear:school.graduationYear ? Number(school.graduationYear) : undefined },
        }),
      });
      const data = (await response.json()) as { details?: Array<{ message?: string }>; error?: string; registrationNumber: string; accessCode: string; waveName: string };
      if (!response.ok) {
        const firstDetail = data.details?.[0]?.message;
        setError(firstDetail || data.error || 'Pendaftaran gagal diproses.');
        return;
      }
      setResult({ registrationNumber:data.registrationNumber, accessCode:data.accessCode, waveName:data.waveName });
    } catch {
      setError('Koneksi terputus. Data belum dapat dikirim. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  }

  async function uploadDocument(type: string) {
    if (!result || !files[type]) return;
    const file = files[type]!;
    const form = new FormData();
    form.set('type', type);
    form.set('file', file);
    const response = await fetch(`/api/registrations/${encodeURIComponent(result.registrationNumber)}/documents`, {
      method:'POST',
      headers:{ 'x-registration-token':result.accessCode },
      body:form,
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) throw new Error(data.error || 'Unggah dokumen gagal.');
    setUploaded((current) => current.includes(type) ? current : [...current, type]);
  }

  async function copyCredentials() {
    if (!result) return;
    const text = `Nomor Pendaftaran: ${result.registrationNumber}\nKode Akses Pribadi: ${result.accessCode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Gagal menyalin otomatis. Silakan salin nomor pendaftaran dan kode akses secara manual.');
    }
  }

  async function downloadProofPdf() {
    if (!result) return;
    setDownloadingPdf(true);
    setError('');
    try {
      const response = await fetch('/api/public/registration-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationNumber: result.registrationNumber,
          accessCode: result.accessCode,
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Gagal membuat bukti pendaftaran PDF.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bukti-pendaftaran-${result.registrationNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh bukti pendaftaran PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (loadingOptions) return <main className="grid min-h-screen place-items-center bg-[#f5f7f2] text-sm text-[#68756f]"><LoaderCircle className="mr-2 animate-spin" size={18}/> Memuat informasi pendaftaran...</main>;

  if (result) return (
    <main className="min-h-screen bg-[#f5f7f2] px-5 py-10">
      <section className="mx-auto max-w-2xl rounded-3xl border border-[#e1e7de] bg-white p-7 shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e9f3eb] text-[#0b5946]"><CheckCircle2 size={30}/></div>
        <p className="mt-6 text-center text-xs font-bold tracking-[.2em] text-[#9a7c38]">PENDAFTARAN TERCATAT</p>
        <h1 className="mt-2 text-center text-3xl font-semibold text-[#17382f]">Terima kasih!</h1>
        <p className="mt-3 text-center text-sm leading-7 text-[#68756f]">Data pendaftaran telah diterima. Simpan nomor pendaftaran dan kode akses berikut untuk mengunggah berkas, memantau verifikasi, dan mengunduh bukti pendaftaran.</p>
        <div className="mt-7 space-y-3 rounded-2xl bg-[#f3f6f1] p-5">
          <p className="text-xs text-[#68756f]">Nomor pendaftaran</p><p className="break-all text-xl font-bold tracking-wide text-[#073d32]">{result.registrationNumber}</p>
          <p className="pt-2 text-xs text-[#68756f]">Kode akses pribadi</p><p className="break-all font-mono text-lg font-bold text-[#17382f]">{result.accessCode}</p>
          <p className="text-xs leading-5 text-[#8a6f35]">Simpan kode ini secara pribadi. Jangan bagikan kepada orang lain.</p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={copyCredentials}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfd9ce] bg-white px-4 py-2.5 text-xs font-semibold text-[#17382f] hover:bg-[#edf1eb]"
            >
              {copied ? <Check size={14} className="text-emerald-700" /> : <Copy size={14} />}
              {copied ? 'Nomor & kode tersalin' : 'Salin nomor & kode akses'}
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={downloadProofPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-[#073d32] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0b5946] disabled:opacity-50"
            >
              {downloadingPdf ? <LoaderCircle size={14} className="animate-spin" /> : <Download size={14} />}
              {downloadingPdf ? 'Menyiapkan PDF...' : 'Unduh bukti pendaftaran (PDF)'}
            </button>
          </div>
        </div>
        <section className="mt-8">
          <h2 className="font-semibold text-[#17382f]">Unggah dokumen persyaratan</h2>
          <p className="mt-2 text-xs leading-5 text-[#68756f]">Format dan batas ukuran mengikuti ketentuan yang ditampilkan. Dokumen disimpan pada penyimpanan privat sekolah. Anda juga dapat melengkapi atau merevisi berkas kapan saja lewat halaman Cek Status.</p>
          <div className="mt-4 space-y-4">
            {requirements.map((req) => (
              <div key={req.type} className="rounded-xl border border-[#e1e6dd] p-4">
                <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-[#17382f]">{req.label}{req.isRequired ? ' *' : ''}</p>{uploaded.includes(req.type) ? <span className="text-xs font-bold text-emerald-700">Terunggah</span> : null}</div>
                <input type="file" accept={req.allowedMimeTypes.join(',')} disabled={uploaded.includes(req.type)} onChange={(e) => setFiles((current) => ({ ...current, [req.type]:e.target.files?.[0] ?? null }))} className="mt-3 block w-full text-xs text-[#68756f] file:mr-3 file:rounded-lg file:border-0 file:bg-[#edf0e9] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#17382f]"/>
                <button type="button" disabled={!files[req.type] || uploaded.includes(req.type)} onClick={() => uploadDocument(req.type).catch((err) => setError(err.message))} className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#073d32] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"><FileUp size={14}/> Unggah dokumen</button>
              </div>
            ))}
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        </section>
        <p className="mt-7 text-xs leading-6 text-[#7b877f]">Pendaftaran gratis. Panitia akan memeriksa data dan dokumen yang telah dikirimkan.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/cek-status" className="inline-flex rounded-full bg-[#073d32] px-5 py-3 text-sm font-semibold text-white">Buka Cek Status</Link>
          <Link href="/" className="inline-flex rounded-full border border-[#dce4dc] px-5 py-3 text-sm font-semibold text-[#17382f]">Kembali ke website</Link>
        </div>
      </section>
    </main>
  );

  if (!options?.available || !options.waves?.length) return (
    <main className="grid min-h-screen place-items-center bg-[#f5f7f2] px-5 py-10">
      <section className="max-w-lg rounded-3xl border border-[#e1e7de] bg-white p-8 text-center shadow-sm">
        <ShieldCheck className="mx-auto text-[#9a7c38]" size={34}/>
        <h1 className="mt-5 text-2xl font-semibold text-[#17382f]">Pendaftaran belum dibuka</h1>
        <p className="mt-3 text-sm leading-7 text-[#68756f]">{options?.message || 'Belum ada gelombang pendaftaran yang tersedia. Silakan periksa kembali informasi resmi sekolah.'}</p>
        <Link href="/" className="mt-6 inline-flex rounded-full bg-[#073d32] px-6 py-3 text-sm font-bold text-white">Kembali ke beranda</Link>
      </section>
    </main>
  );

  return (
    <main className="min-h-screen bg-[#f5f7f2] px-4 py-7 sm:px-5 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#476157] hover:text-[#073d32]"><ArrowLeft size={16}/> Kembali ke beranda</Link>
        <section className="mt-6 rounded-3xl border border-[#e1e7de] bg-white p-5 shadow-sm sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-xs font-bold tracking-[.2em] text-[#9a7c38]">SPMB{options.academicYear?.code ? ` ${options.academicYear.code}` : ''}</p><h1 className="mt-2 text-3xl font-semibold text-[#17382f]">Formulir Pendaftaran</h1><p className="mt-2 text-sm text-[#68756f]">Lengkapi data calon murid dengan benar.</p></div>
            <span className="rounded-full bg-[#edf0e9] px-4 py-2 text-xs font-bold text-[#0b5946]">Biaya Rp0 · Gratis</span>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-2">
            {['Calon murid','Orang tua & sekolah','Konfirmasi'].map((name,index)=><div key={name}><div className={`h-1.5 rounded-full ${index <= step ? 'bg-[#0b5946]' : 'bg-[#e4e9e2]'}`}/><p className={`mt-2 text-[10px] font-semibold sm:text-xs ${index === step ? 'text-[#0b5946]' : 'text-[#8a958e]'}`}>{name}</p></div>)}
          </div>

          <form onSubmit={submitRegistration} className="mt-8">
            {step === 0 && <div className="space-y-6">
              <div><h2 className="text-lg font-semibold text-[#17382f]">Data calon murid</h2><p className="mt-1 text-xs text-[#7b877f]">Kolom bertanda * wajib diisi.</p></div>
              <Field label="Gelombang pendaftaran" required><select value={waveId} onChange={(e)=>setWaveId(e.target.value)} className={inputClass}><option value="">Pilih gelombang</option>{options.waves!.map((wave)=><option key={wave.id} value={wave.id}>{wave.name}</option>)}</select></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nama lengkap" required><input className={inputClass} value={applicant.fullName} onChange={(e)=>updateApplicant('fullName',e.target.value)} maxLength={120} required/></Field>
                <Field label="Nama panggilan"><input className={inputClass} value={applicant.nickname} onChange={(e)=>updateApplicant('nickname',e.target.value)} maxLength={60}/></Field>
                <Field label="NIK calon murid"><input className={inputClass} inputMode="numeric" value={applicant.nik} onChange={(e)=>updateApplicant('nik',e.target.value.replace(/\D/g,'').slice(0,16))} placeholder="16 digit"/></Field>
                <Field label="NISN"><input className={inputClass} inputMode="numeric" value={applicant.nisn} onChange={(e)=>updateApplicant('nisn',e.target.value.replace(/\D/g,'').slice(0,10))} placeholder="10 digit"/></Field>
                <Field label="Jenis kelamin" required><select className={inputClass} value={applicant.gender} onChange={(e)=>updateApplicant('gender',e.target.value as Applicant['gender'])}><option value="MALE">Laki-laki</option><option value="FEMALE">Perempuan</option></select></Field>
                <Field label="Agama"><input className={inputClass} value={applicant.religion} onChange={(e)=>updateApplicant('religion',e.target.value)} maxLength={40}/></Field>
                <Field label="Tempat lahir" required><input className={inputClass} value={applicant.birthPlace} onChange={(e)=>updateApplicant('birthPlace',e.target.value)} required maxLength={100}/></Field>
                <Field label="Tanggal lahir" required><input type="date" className={inputClass} value={applicant.birthDate} onChange={(e)=>updateApplicant('birthDate',e.target.value)} required/></Field>
              </div>
              <h3 className="border-t border-[#edf0e9] pt-5 font-semibold text-[#17382f]">Alamat calon murid</h3>
              <Field label="Alamat lengkap" required><textarea className={inputClass} rows={2} value={applicant.address} onChange={(e)=>updateApplicant('address',e.target.value)} required maxLength={500}/></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Desa / Kelurahan" required><input className={inputClass} value={applicant.village} onChange={(e)=>updateApplicant('village',e.target.value)} required/></Field>
                <Field label="Kecamatan" required><input className={inputClass} value={applicant.district} onChange={(e)=>updateApplicant('district',e.target.value)} required/></Field>
                <Field label="Kabupaten / Kota" required><input className={inputClass} value={applicant.regency} onChange={(e)=>updateApplicant('regency',e.target.value)} required/></Field>
                <Field label="Provinsi" required><input className={inputClass} value={applicant.province} onChange={(e)=>updateApplicant('province',e.target.value)} required/></Field>
                <Field label="Kode pos"><input className={inputClass} value={applicant.postalCode} onChange={(e)=>updateApplicant('postalCode',e.target.value)} maxLength={10}/></Field>
                <Field label="Nomor HP calon murid"><input className={inputClass} value={applicant.phone} onChange={(e)=>updateApplicant('phone',e.target.value)} maxLength={25}/></Field>
                <Field label="Email calon murid"><input type="email" className={inputClass} value={applicant.email} onChange={(e)=>updateApplicant('email',e.target.value)} maxLength={254}/></Field>
              </div>
            </div>}

            {step === 1 && <div className="space-y-7">
              <div><h2 className="text-lg font-semibold text-[#17382f]">Data orang tua / wali</h2><p className="mt-1 text-xs text-[#7b877f]">Isi setidaknya satu data orang tua atau wali.</p></div>
              {parents.map((parent,index)=><section key={parent.type} className="rounded-2xl border border-[#e1e6dd] p-4 sm:p-5">
                <div className="flex items-center justify-between"><h3 className="font-semibold text-[#17382f]">{parent.type === 'FATHER' ? 'Ayah' : parent.type === 'MOTHER' ? 'Ibu' : 'Wali'}</h3>{parent.type === 'GUARDIAN' && <button type="button" onClick={()=>setParents((current)=>current.filter((_,i)=>i!==index))} className="text-xs text-red-600">Hapus</button>}</div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Nama lengkap"><input className={inputClass} value={parent.fullName} onChange={(e)=>updateParent(index,'fullName',e.target.value)} maxLength={120}/></Field>
                  <Field label="NIK"><input className={inputClass} inputMode="numeric" value={parent.nik} onChange={(e)=>updateParent(index,'nik',e.target.value.replace(/\D/g,'').slice(0,16))} maxLength={16}/></Field>
                  <Field label="Pekerjaan"><input className={inputClass} value={parent.occupation} onChange={(e)=>updateParent(index,'occupation',e.target.value)} maxLength={100}/></Field>
                  <Field label="Pendidikan terakhir"><input className={inputClass} value={parent.education} onChange={(e)=>updateParent(index,'education',e.target.value)} maxLength={80}/></Field>
                  <Field label="Nomor HP"><input className={inputClass} value={parent.phone} onChange={(e)=>updateParent(index,'phone',e.target.value)} maxLength={25}/></Field>
                  <Field label="Email"><input type="email" className={inputClass} value={parent.email} onChange={(e)=>updateParent(index,'email',e.target.value)} maxLength={254}/></Field>
                  <div className="sm:col-span-2"><Field label="Alamat (jika berbeda)"><textarea className={inputClass} rows={2} value={parent.address} onChange={(e)=>updateParent(index,'address',e.target.value)} maxLength={500}/></Field></div>
                </div>
              </section>)}
              {!parents.some((parent)=>parent.type==='GUARDIAN') && <button type="button" onClick={()=>setParents((current)=>[...current,emptyParent('GUARDIAN')])} className="rounded-full border border-[#dce4dc] px-4 py-2.5 text-xs font-semibold text-[#0b5946]">+ Tambahkan wali</button>}
              <div className="border-t border-[#edf0e9] pt-6"><h2 className="text-lg font-semibold text-[#17382f]">Sekolah asal</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Nama sekolah asal" required><input className={inputClass} value={school.name} onChange={(e)=>setSchool({...school,name:e.target.value})} required maxLength={180}/></Field>
                <Field label="NPSN"><input className={inputClass} value={school.npsn} onChange={(e)=>setSchool({...school,npsn:e.target.value})} maxLength={20}/></Field>
                <Field label="Tahun lulus"><input type="number" className={inputClass} value={school.graduationYear} onChange={(e)=>setSchool({...school,graduationYear:e.target.value})} min="2020" max="2035"/></Field>
                <Field label="Nomor ijazah (jika tersedia)"><input className={inputClass} value={school.examNumber} onChange={(e)=>setSchool({...school,examNumber:e.target.value})} maxLength={80}/></Field>
                <div className="sm:col-span-2"><Field label="Alamat sekolah asal"><textarea className={inputClass} rows={2} value={school.address} onChange={(e)=>setSchool({...school,address:e.target.value})} maxLength={500}/></Field></div>
              </div></div>
            </div>}

            {step === 2 && <div className="space-y-5">
              <h2 className="text-lg font-semibold text-[#17382f]">Periksa sebelum dikirim</h2>
              <div className="rounded-2xl bg-[#f3f6f1] p-5 text-sm leading-7 text-[#53645b]">
                <p><strong>Calon murid:</strong> {applicant.fullName}</p>
                <p><strong>Gelombang:</strong> {options.waves?.find((wave)=>wave.id===waveId)?.name}</p>
                <p><strong>Sekolah asal:</strong> {school.name}</p>
                <p><strong>Orang tua/wali:</strong> {parents.filter((parent)=>parent.fullName.trim()).map((parent)=>parent.fullName).join(', ')}</p>
                <p><strong>Biaya pendaftaran:</strong> Rp0 (Gratis)</p>
              </div>
              <label className="flex items-start gap-3 rounded-xl border border-[#e1e6dd] p-4 text-xs leading-6 text-[#52635a]"><input type="checkbox" required className="mt-1 accent-[#0b5946]"/>Saya menyatakan data yang saya isi benar dan memberikan persetujuan agar data calon murid diproses untuk keperluan penerimaan murid baru sesuai kebijakan privasi sekolah.</label>
              <p className="text-xs leading-6 text-[#7b877f]">Setelah dikirim, kamu akan menerima nomor pendaftaran dan kode akses pribadi. Simpan keduanya untuk keperluan selanjutnya.</p>
            </div>}

            {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0e9] pt-6">
              {step > 0 ? <button type="button" onClick={()=>{setError('');setStep((current)=>current-1)}} className="inline-flex items-center gap-2 rounded-full border border-[#dce4dc] px-5 py-3 text-sm font-semibold text-[#52635a]"><ArrowLeft size={16}/> Sebelumnya</button> : <span/>}
              {step < 2 ? <button type="button" onClick={nextStep} className="inline-flex items-center gap-2 rounded-full bg-[#073d32] px-6 py-3 text-sm font-bold text-white">Lanjut <ArrowRight size={16}/></button> : <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-full bg-[#073d32] px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{submitting ? <LoaderCircle className="animate-spin" size={16}/> : <CheckCircle2 size={16}/>} {submitting ? 'Mengirim...' : 'Kirim pendaftaran'}</button>}
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
