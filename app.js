// ============================================
// APPLICATION ANGULARJS - GESTION DE VOTE
// ============================================

const app = angular.module('voteApp', []);

// ============================================
// CONTROLLER PRINCIPAL
// ============================================

app.controller('MainController', function($scope, $window, $timeout, VoteService) {
    console.log('MainController initialisé');

    // ===== DONNÉES =====
    $scope.positions = {
        president: "Président",
        secretary: "Secrétaire Général",
        treasurer: "Trésorier",
        vice_president: "Vice-Président",
        culture: "Responsable Culture"
    };

    $scope.candidates = [];

    $scope.votes = VoteService.getVotes();
    $scope.userVotes = VoteService.getUserVotes();

    // Charts
    let voteDistributionChart = null;
    let topCandidatesChart = null;
    let positionPercentageChart = null;

    // ===== MÉTHODES =====

    // Obtenir les candidats d'une position
    $scope.getCandidatesByPosition = function(position) {
        return $scope.candidates.filter(c => c.position === position);
    };

    // Obtenir le nom d'une position
    $scope.getPositionName = function(position) {
        return $scope.positions[position];
    };

    // Obtenir le nombre total de positions
    $scope.getPositionCount = function() {
        return Object.keys($scope.positions).length;
    };

    // Obtenir le nombre total de votes
    $scope.getTotalVotes = function() {
        return Object.values($scope.votes).reduce((sum, count) => sum + count, 0);
    };

    // Obtenir les votes d'un candidat
    $scope.getVotes = function(candidateId) {
        return $scope.votes[candidateId] || 0;
    };

    // Obtenir le pourcentage de votes
    $scope.getPercentage = function(candidateId, positionKey) {
        const positionCandidates = $scope.getCandidatesByPosition(positionKey);
        const totalVotes = positionCandidates.reduce((sum, c) => sum + $scope.getVotes(c.id), 0);
        
        if (totalVotes === 0) return 0;
        return Math.round(($scope.getVotes(candidateId) / totalVotes) * 100);
    };

    // Obtenir le gagnant d'un poste
    $scope.getWinnerByPosition = function(positionKey) {
        const candidates = $scope.getCandidatesByPosition(positionKey);
        if (candidates.length === 0) return null;
        
        let winner = candidates[0];
        candidates.forEach(candidate => {
            if ($scope.getVotes(candidate.id) > $scope.getVotes(winner.id)) {
                winner = candidate;
            }
        });
        
        return $scope.getVotes(winner.id) > 0 ? winner : null;
    };

    // Obtenir le candidat leader
    $scope.getTopCandidate = function() {
        if ($scope.candidates.length === 0) return { name: 'N/A' };
        return $scope.candidates.reduce((top, current) => 
            $scope.getVotes(current.id) > $scope.getVotes(top.id) ? current : top
        );
    };

    // ===== CHARTS =====
    
    $scope.initCharts = function() {
        $timeout(function() {
            $scope.updateVoteDistributionChart();
        }, 200);
    };

    $scope.updateVoteDistributionChart = function() {
        const ctx = document.getElementById('voteDistributionChart');
        if (!ctx) return;

        const data = {};
        Object.keys($scope.positions).forEach(posKey => {
            const candidates = $scope.getCandidatesByPosition(posKey);
            const totalVotes = candidates.reduce((sum, c) => sum + $scope.getVotes(c.id), 0);
            data[$scope.positions[posKey]] = totalVotes;
        });

        // Détruire l'ancien graphique s'il existe
        const existingChart = Chart.getChart('voteDistributionChart');
        if (existingChart) {
            existingChart.destroy();
        }

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(data),
                datasets: [{
                    data: Object.values(data),
                    backgroundColor: [
                        '#3498db',
                        '#2ecc71',
                        '#f39c12',
                        '#e74c3c',
                        '#9b59b6'
                    ],
                    borderColor: '#fff',
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            font: { size: 12, weight: 'bold' },
                            padding: 15,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    };

    // ===== MODAL STATE =====
    $scope.selectedCandidate = null;
    $scope.showDetailsModal = false;
    $scope.alertMessage = '';
    $scope.alertTitle = '';
    $scope.alertType = '';
    $scope.showAlert = false;
    $scope.showConfirm = false;
    $scope.confirmTitle = '';
    $scope.confirmMessage = '';
    $scope.confirmCallback = null;

    // Afficher une alerte personnalisée
    $scope.showAlertModal = function(title, message, type = 'info') {
        $scope.alertTitle = title;
        $scope.alertMessage = message;
        $scope.alertType = type;
        $scope.showAlert = true;
        
        if (type === 'success') {
            setTimeout(() => {
                $scope.closeAlert();
            }, 4000);
        }
    };

    // Fermer l'alerte
    $scope.closeAlert = function() {
        $scope.showAlert = false;
        $scope.alertMessage = '';
        $scope.alertTitle = '';
        $scope.alertType = '';
    };

    // Afficher une confirmation
    $scope.showConfirmModal = function(title, message, callback) {
        $scope.confirmTitle = title;
        $scope.confirmMessage = message;
        $scope.confirmCallback = callback;
        $scope.showConfirm = true;
    };

    // Confirmer l'action
    $scope.confirmAction = function() {
        $scope.showConfirm = false;
        if ($scope.confirmCallback) {
            $scope.confirmCallback();
        }
    };

    // Annuler la confirmation
    $scope.cancelConfirm = function() {
        $scope.showConfirm = false;
        $scope.confirmCallback = null;
    };

    // Montrer les détails d'un candidat
    $scope.showCandidateDetails = function(candidate) {
        $scope.selectedCandidate = candidate;
        $scope.showDetailsModal = true;
    };

    // Fermer la modal
    $scope.closeDetailsModal = function() {
        $scope.showDetailsModal = false;
        $scope.selectedCandidate = null;
    };

    // Soumettre le vote
    $scope.submitVote = function() {
        const hasVotes = Object.keys($scope.userVotes).length > 0;
        
        if (!hasVotes) {
            $scope.showAlertModal('⚠ Attention', 'Veuillez sélectionner au moins un candidat!', 'warning');
            return;
        }

        $scope.showConfirmModal(
            'Confirmer votre vote',
            'Êtes-vous sûr de vouloir soumettre votre vote? Vous ne pourrez plus le modifier.',
            function() {
                for (const [posKey, candidateId] of Object.entries($scope.userVotes)) {
                    $scope.votes[candidateId] = ($scope.votes[candidateId] || 0) + 1;
                }

                VoteService.saveVotes($scope.votes);
                VoteService.saveUserVotes({});

                $scope.showAlertModal('✅ Succès', 'Votre vote a été enregistré avec succès!', 'success');
                $scope.userVotes = {}; // Réinitialiser les votes utilisateur
                $scope.refreshResults();
            }
        );
    };

    // Réinitialiser les votes
    $scope.resetVote = function() {
        $scope.showConfirmModal(
            'Réinitialiser votre vote',
            'Êtes-vous sûr de vouloir réinitialiser votre vote?',
            function() {
                $scope.userVotes = {};
                VoteService.saveUserVotes($scope.userVotes);
                $scope.showAlertModal('ℹ Information', 'Votre vote a été réinitialisé.', 'info');
            }
        );
    };

    // Réinitialiser tous les votes
    $scope.resetAllVotes = function() {
        $scope.showConfirmModal(
            '⚠ Attention!',
            'Réinitialiser TOUS les votes? Cette action est irréversible!',
            function() {
                $scope.votes = {};
                $scope.userVotes = {};
                VoteService.saveVotes($scope.votes);
                VoteService.saveUserVotes($scope.userVotes);
                $scope.showAlertModal('✅ Succès', 'Tous les votes ont été réinitialisés.', 'success');
                $scope.refreshResults();
            }
        );
    };

    // Actualiser les résultats
    $scope.refreshResults = function() {
        $scope.$apply();
        $timeout(function() {
            $scope.initCharts();
        }, 100);
    };

    // Changer la photo d'un candidat
    $scope.changePhoto = function(candidate, event) {
        event.stopPropagation();
        const fileInput = document.getElementById('hiddenFileInput');
        fileInput.onchange = function(e) {
            $scope.uploadPhoto(candidate, e);
        };
        fileInput.click();
    };

    // Télécharger une photo
    $scope.uploadPhoto = function(candidate, event) {
        const file = event.target.files[0];
        if (!file) return;

        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
        if (!validTypes.includes(file.type)) {
            $scope.showAlertModal('❌ Format invalide', 'Formats acceptés: JPG, PNG ou GIF uniquement.', 'error');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            $scope.showAlertModal('❌ Fichier trop volumineux', 'Taille maximale: 5MB.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            candidate.photo = e.target.result;
            $scope.$apply();
            $scope.showAlertModal('✅ Succès', 'Photo mise à jour avec succès!', 'success');
        };
        reader.readAsDataURL(file);
    };

    // Exporter les résultats
    $scope.exportResults = function() {
        let csv = 'Poste,Candidat,Votes,Pourcentage\n';

        for (const [posKey, posName] of Object.entries($scope.positions)) {
            const posCandidates = $scope.getCandidatesByPosition(posKey);
            const totalVotes = posCandidates.reduce((sum, c) => sum + $scope.getVotes(c.id), 0);

            posCandidates.forEach(candidate => {
                const votes = $scope.getVotes(candidate.id);
                const percent = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                csv += `${posName},${candidate.name},${votes},${percent}%\n`;
            });
        }

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = $window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `resultats_votes_${Date.now()}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        $scope.showAlertModal('✅ Succès', 'Résultats exportés avec succès!', 'success');
    };

    // Trigger file input
    $scope.triggerFileInput = function(id) {
        document.getElementById(id).click();
    };

    // Ajouter un candidat
    $scope.showAddCandidateModal = function() {
        const name = prompt('Nom complet:');
        if (!name) return;
        
        const email = prompt('Email:');
        if (!email) return;
        
        const phone = prompt('Téléphone:');
        if (!phone) return;
        
        const posKey = prompt('Poste (president/secretary/treasurer/vice_president/culture):');
        if (!posKey || !$scope.positions[posKey]) {
            $scope.showAlertModal('❌ Erreur', 'Poste invalide!', 'error');
            return;
        }

        const newCandidate = {
            id: Date.now(), // Utiliser timestamp au lieu de length
            name: name,
            email: email,
            phone: phone,
            position: posKey,
            photo: "",
            programme: "Programme à définir"
        };

        $scope.candidates.push(newCandidate);
        $scope.$apply();
        $scope.showAlertModal('✅ Succès', 'Candidat ajouté avec succès!', 'success');
        $scope.initCharts();
    };

    // Ajouter des candidats de test
    $scope.addTestCandidates = function() {
        const testCandidates = [
            { name: "Ali Sarr", position: "president", email: "ali@example.com", phone: "773456789" },
            { name: "Fatou Diop", position: "president", email: "fatou@example.com", phone: "774567890" },
            { name: "Moussa Ndiaye", position: "secretary", email: "moussa@example.com", phone: "775678901" },
            { name: "Aissatou Ba", position: "secretary", email: "aissatou@example.com", phone: "776789012" },
            { name: "Ibrahima Fall", position: "treasurer", email: "ibrahima@example.com", phone: "777890123" },
            { name: "Mariam Sow", position: "treasurer", email: "mariam@example.com", phone: "778901234" },
            { name: "Cheikh Lo", position: "vice_president", email: "cheikh@example.com", phone: "779012345" },
            { name: "Khadija Kane", position: "vice_president", email: "khadija@example.com", phone: "780123456" },
            { name: "Omar Gueye", position: "culture", email: "omar@example.com", phone: "781234567" },
            { name: "Rama Diallo", position: "culture", email: "rama@example.com", phone: "782345678" }
        ];

        $scope.candidates = testCandidates.map((c, i) => ({
            id: i + 1,
            name: c.name,
            email: c.email,
            phone: c.phone,
            position: c.position,
            photo: "",
            programme: "Programme à définir"
        }));

        // Ajouter des votes de test
        $scope.votes = {
            1: 5, 2: 3, 3: 4, 4: 6, 5: 2, 6: 7, 7: 3, 8: 5, 9: 4, 10: 6
        };
        VoteService.saveVotes($scope.votes);

        $scope.$apply();
        $scope.initCharts();
        $scope.showAlertModal('✅ Succès', 'Données de test ajoutées!', 'success');
    };

    // Initialiser les graphiques au chargement
    $scope.$watch('candidates.length', function(newVal) {
        if (newVal > 0) {
            $scope.initCharts();
        }
    });
});

// ============================================
// SERVICE DE VOTE
// ============================================

app.service('VoteService', function($window) {
    this.getVotes = function() {
        const stored = $window.localStorage.getItem('votes');
        return stored ? JSON.parse(stored) : {};
    };

    this.saveVotes = function(votes) {
        $window.localStorage.setItem('votes', JSON.stringify(votes));
    };

    this.getUserVotes = function() {
        const stored = $window.localStorage.getItem('userVotes');
        return stored ? JSON.parse(stored) : {};
    };

    this.saveUserVotes = function(votes) {
        $window.localStorage.setItem('userVotes', JSON.stringify(votes));
    };
});