// ==========================
// CONFIGURAÇÃO DO SUPABASE
// ==========================

const SUPABASE_URL =
'https://likpgqykiiodtdxwptyq.supabase.co';

const SUPABASE_KEY =
'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxpa3BncXlraWlvZHRkeHdwdHlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwMDkwMTUsImV4cCI6MjA5NTU4NTAxNX0.CLc0otzOIeF8zoOJDFvacYoKmC4quD04EJGl7V7PHYM';

// CRIA A CONEXÃO COM O SUPABASE
const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const STORAGE_BUCKET = 'pet-photos';

// ==========================
// ELEMENTOS HTML
// ==========================

const form = document.querySelector('form');
const tbody = document.getElementById('tabela-pets');
const petsContainer = document.getElementById('pets-container');
const feedback = document.getElementById('feedback');
const submitButton = form?.querySelector('input[type="submit"]');

// ==========================
// FUNÇÃO DE MENSAGEM
// ==========================

function mostrarMensagem(
    texto,
    tipo = 'success'
) {

    if (!feedback) return;

    feedback.textContent = texto;
    feedback.style.padding = '10px';
    feedback.style.marginBottom = '10px';
    feedback.style.borderRadius = '8px';
    feedback.style.textAlign = 'center';

    if (tipo === 'success') {
        feedback.style.background = '#16a34a';
        feedback.style.color = 'white';
    }

    if (tipo === 'error') {
        feedback.style.background = '#dc2626';
        feedback.style.color = 'white';
    }

    setTimeout(() => {
        feedback.textContent = '';
        feedback.style.background = 'transparent';
    }, 3000);
}

// ==========================
// BOTÃO LOADING
// ==========================

function setLoading(status) {
    if (!submitButton) return;

    submitButton.disabled = status;
    submitButton.value = status
        ? 'Carregando...'
        : 'Cadastrar';
}

// ==========================
// UPLOAD DE FOTO
// ==========================

async function uploadPetPhoto(file) {
    if (!file) return null;

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}.${fileExt}`;
    const filePath = fileName;

    const { data, error: uploadError } = await supabaseClient
        .storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false
        });

    if (uploadError) {
        throw uploadError;
    }

    const { data: publicData, error: urlError } = await supabaseClient
        .storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(filePath);

    if (urlError) {
        throw urlError;
    }

    return publicData.publicUrl;
}

// ==========================
// LISTAR PETS
// ==========================

async function carregarPets() {
    try {
        let query = supabaseClient
            .from('pets')
            .select('*')
            .order('id', {
                ascending: false
            });

        let data, error;

        try {
            // timeout de 5 segundos para carregar pets
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('carregarPets timeout')), 5000)
            );

            const result = await Promise.race([query, timeoutPromise]);
            data = result.data;
            error = result.error;
        } catch (err) {
            error = err;
            data = null;
        }

        if (error) {
            console.error(error);
            mostrarMensagem(
                error.message || 'Erro ao carregar pets',
                'error'
            );
            return;
        }

        renderPetTable(data);
    } catch (err) {
        console.error(err);
        mostrarMensagem(
            'Erro ao carregar pets',
            'error'
        );
    }
}

function renderPetTable(data) {
    if (!tbody) return;
    tbody.innerHTML = '';

    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 20px;">Nenhum pet registrado</td></tr>';
        return;
    }

    data.forEach((pet) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${pet.nome_dono || '—'}</td>
            <td>${pet.nome}</td>
            <td>${pet.raca}</td>
            <td>${pet.idade}</td>
            <td>${pet.especie}</td>
            <td>${pet.peso || '—'}</td>
            <td>${pet.observacoes || '—'}</td>
            <td>
                <button class="btn-editar" onclick="editarPet(${pet.id})">Editar</button>
                <button class="btn-excluir" onclick="excluirPet(${pet.id})">Excluir</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function formatDate(value) {
    if (!value) return 'Não disponível';
    return new Date(value).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// ==========================
// CADASTRAR PET
// ==========================

if (form) {
    form.addEventListener(
        'submit',
        async (event) => {

            event.preventDefault();

            setLoading(true);

            try {

                const nomeDono =
                document
                .getElementById('NomeDono')
                .value;

                const nome =
                document
                .getElementById('NomePet')
                .value;

                const raca =
                document
                .getElementById('RacaPet')
                .value;

                const idade =
                document
                .getElementById('IdadePet')
                .value;

                const especie =
                document
                .getElementById('EspeciePet')
                .value;

                const peso =
                document
                .getElementById('PesoPet')
                .value;

                const observacoes =
                document
                .getElementById('ObservacoesPet')
                .value;

                const fotoArquivo =
                document
                .getElementById('FotoPet')
                .files[0];

                let photoUrl = null;
                if (fotoArquivo) {
                    photoUrl = await uploadPetPhoto(fotoArquivo);
                }

                let error, insertData;

                try {
                    // timeout de 5 segundos para insert
                    const timeoutPromise = new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('insert timeout')), 5000)
                    );

                    const insertPromise = supabaseClient
                        .from('pets')
                        .insert([
                            {
                                nome,
                                nome_dono: nomeDono,
                                raca,
                                idade,
                                especie,
                                peso,
                                observacoes,
                                photo_url: photoUrl
                            }
                        ]);

                    insertData = await Promise.race([insertPromise, timeoutPromise]);
                    error = insertData.error;
                } catch (err) {
                    error = err;
                }

                if (error) {

                    console.error(error);

                    mostrarMensagem(
                        error.message || 'Erro ao cadastrar pet',
                        'error'
                    );

                    setLoading(false);

                    return;
                }

                Swal.fire({

                    title: 'Sucesso!',

                    text:
                    'Pet cadastrado com sucesso.',

                    icon: 'success',

                    background: '#1e293b',

                    color: '#fff',

                    confirmButtonColor: '#3b82f6'
                });

                form.reset();
                document.getElementById('FotoPet').value = '';
                document.getElementById('ObservacoesPet').value = '';

                carregarPets();

            } catch (err) {

                console.error(err);

                mostrarMensagem(
                    'Erro inesperado',
                    'error'
                );
            }

            setLoading(false);
        }
    );
}

// ==========================
// EXCLUIR PET
// ==========================

async function excluirPet(id) {

    const resultado = await Swal.fire({

        title: 'Excluir Pet?',

        text:
        'Essa ação não poderá ser desfeita.',

        icon: 'warning',

        showCancelButton: true,

        confirmButtonText: 'Sim, excluir',

        cancelButtonText: 'Cancelar',

        confirmButtonColor: '#ef4444',

        cancelButtonColor: '#64748b',

        background: '#1e293b',

        color: '#fff'
    });

    if (!resultado.isConfirmed) return;

    let error;

    try {
        // timeout de 5 segundos para delete
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 5000)
        );

        const deletePromise = supabaseClient
            .from('pets')
            .delete()
            .eq('id', id);

        const result = await Promise.race([deletePromise, timeoutPromise]);
        error = result.error;
    } catch (err) {
        error = err;
    }

    if (error) {

        console.error(error);

        Swal.fire({

            title: 'Erro',

            text: error.message,

            icon: 'error',

            background: '#1e293b',

            color: '#fff'
        });

        return;
    }

    Swal.fire({

        title: 'Excluído!',

        text: 'Pet removido com sucesso.',

        icon: 'success',

        timer: 1800,

        showConfirmButton: false,

        background: '#1e293b',

        color: '#fff'
    });

    carregarPets();
}

// ==========================
// EDITAR PET
// ==========================

async function editarPet(id) {

    let petData;

    try {
        // timeout de 5 segundos para carregar pet
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 5000)
        );

        const selectPromise = supabaseClient
            .from('pets')
            .select('*')
            .eq('id', id)
            .single();

        const result = await Promise.race([selectPromise, timeoutPromise]);
        petData = result.data;

        if (result.error) {
            throw result.error;
        }
    } catch (err) {
        Swal.fire({
            title: 'Erro',
            text: 'Não foi possível carregar o pet',
            icon: 'error',
            background: '#1e293b',
            color: '#fff'
        });
        return;
    }

    const pet = petData;

    const { value: formValues } =
    await Swal.fire({

        title: 'Editar Pet',

        html: `

            <input
                id="swal-nome-dono"
                class="swal2-input"
                placeholder="Nome do Dono"
                value="${pet.nome_dono || ''}"
            >

            <input
                id="swal-nome"
                class="swal2-input"
                placeholder="Nome"
                value="${pet.nome}"
            >

            <input
                id="swal-raca"
                class="swal2-input"
                placeholder="Raça"
                value="${pet.raca}"
            >

            <input
                id="swal-idade"
                class="swal2-input"
                placeholder="Idade"
                value="${pet.idade}"
            >

            <input
                id="swal-especie"
                class="swal2-input"
                placeholder="Espécie"
                value="${pet.especie}"
            >

            <input
                id="swal-peso"
                class="swal2-input"
                placeholder="Peso"
                value="${pet.peso || ''}"
            >

            <textarea
                id="swal-observacoes"
                class="swal2-textarea"
                placeholder="Observações"
            >${pet.observacoes || ''}</textarea>
        `,

        focusConfirm: false,

        showCancelButton: true,

        confirmButtonText: 'Salvar',

        cancelButtonText: 'Cancelar',

        confirmButtonColor: '#3b82f6',

        cancelButtonColor: '#64748b',

        background: '#1e293b',

        color: '#fff',

        preConfirm: () => {

            return {

                nome_dono:
                document
                .getElementById('swal-nome-dono')
                .value,

                nome:
                document
                .getElementById('swal-nome')
                .value,

                raca:
                document
                .getElementById('swal-raca')
                .value,

                idade:
                document
                .getElementById('swal-idade')
                .value,

                especie:
                document
                .getElementById('swal-especie')
                .value,

                peso:
                document
                .getElementById('swal-peso')
                .value,

                observacoes:
                document
                .getElementById('swal-observacoes')
                .value
            };
        }
    });

    if (!formValues) return;

    let error;

    try {
        // timeout de 5 segundos para update
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 5000)
        );

        const updatePromise = supabaseClient
            .from('pets')
            .update(formValues)
            .eq('id', id);

        const result = await Promise.race([updatePromise, timeoutPromise]);
        error = result.error;
    } catch (err) {
        error = err;
    }

    if (error) {

        console.error(error);

        Swal.fire({

            title: 'Erro',

            text: error.message || 'Erro ao atualizar',

            icon: 'error',

            background: '#1e293b',

            color: '#fff'
        });

        return;
    }

    Swal.fire({

        title: 'Atualizado!',

        text: 'Pet atualizado com sucesso.',

        icon: 'success',

        timer: 1800,

        showConfirmButton: false,

        background: '#1e293b',

        color: '#fff'
    });

    carregarPets();
}

// ==========================
// INICIA O SISTEMA
// ==========================

carregarPets();
